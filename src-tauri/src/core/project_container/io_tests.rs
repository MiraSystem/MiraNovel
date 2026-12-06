use super::error::ContainerError;
use super::payload::PayloadReader;
use super::reader::ContainerReader;
use super::validation::{
    ContainerLimits, sanitize_entry_path, validate_entry_limits,
    validate_required_project_structure,
};
use super::writer::ContainerWriter;
use std::fs;
use std::io::{Cursor, Read, Seek, SeekFrom};
use tempfile::tempdir;

#[test]
fn test_payload_reader_bounds_and_seek() {
    let mut data = vec![0u8; 100];
    data[10..30].copy_from_slice(b"0123456789abcdefghij");
    let mut cursor = Cursor::new(data);

    let mut reader = PayloadReader::new(&mut cursor, 10, 20).expect("PayloadReader init");
    assert_eq!(reader.length(), 20);
    assert_eq!(reader.position(), 0);

    let mut buf = [0u8; 10];
    let n = reader.read(&mut buf).expect("read");
    assert_eq!(n, 10);
    assert_eq!(&buf, b"0123456789");
    assert_eq!(reader.position(), 10);

    // Seek to end
    let pos = reader.seek(SeekFrom::End(-5)).expect("seek");
    assert_eq!(pos, 15);
    let mut buf5 = [0u8; 5];
    let n5 = reader.read(&mut buf5).expect("read remaining");
    assert_eq!(n5, 5);
    assert_eq!(&buf5, b"fghij");

    // EOF reached
    let n_eof = reader.read(&mut buf5).expect("read at eof");
    assert_eq!(n_eof, 0);

    // Invalid seek before start
    assert!(reader.seek(SeekFrom::Start(100)).is_ok());
    assert!(reader.seek(SeekFrom::End(-50)).is_err());
}

#[test]
fn test_sanitize_entry_path_prevents_zip_slip() {
    let temp = tempdir().expect("tempdir");
    let base = temp.path();

    // Valide Pfade
    let valid = sanitize_entry_path("docs/scene-001.miramark", base).expect("valid path");
    assert_eq!(valid, base.join("docs/scene-001.miramark"));

    // Illegale Zip-Slip-Pfade
    assert!(matches!(
        sanitize_entry_path("../evil.txt", base).unwrap_err(),
        ContainerError::ZipSlipDetected(_)
    ));
    assert!(matches!(
        sanitize_entry_path("/etc/shadow", base).unwrap_err(),
        ContainerError::ZipSlipDetected(_)
    ));
    assert!(matches!(
        sanitize_entry_path("docs/../../etc/passwd", base).unwrap_err(),
        ContainerError::ZipSlipDetected(_)
    ));
    assert!(matches!(
        sanitize_entry_path("docs/C:/boot.ini", base).unwrap_err(),
        ContainerError::ZipSlipDetected(_)
    ));
    assert!(matches!(
        sanitize_entry_path("docs/\0evil.txt", base).unwrap_err(),
        ContainerError::ZipSlipDetected(_)
    ));
}

#[test]
fn test_validate_entry_limits() {
    let limits = ContainerLimits {
        max_file_count: 10,
        max_single_file_size: 1000,
        max_total_uncompressed_size: 5000,
        max_compression_ratio: 10.0,
    };

    // OK
    assert!(validate_entry_limits("file.txt", 500, 100, None, &limits).is_ok());

    // Symlink abweisen (Unix 0o120777)
    let err_symlink =
        validate_entry_limits("symlink", 100, 50, Some(0o120777), &limits).unwrap_err();
    assert!(matches!(err_symlink, ContainerError::ZipSlipDetected(_)));

    // Dateigröße überschritten
    let err_size = validate_entry_limits("large.bin", 2000, 500, None, &limits).unwrap_err();
    assert!(matches!(err_size, ContainerError::ResourceLimitExceeded(_)));

    // Zip-Bombe (Ratio > 10.0 ab 64KB)
    let err_bomb = validate_entry_limits("bomb.txt", 200_000, 5_000, None, &limits).unwrap_err();
    assert!(matches!(err_bomb, ContainerError::ResourceLimitExceeded(_)));
}

#[test]
fn test_validate_required_project_structure() {
    let complete = vec![
        "manifest.json".into(),
        "project.json".into(),
        "binder.json".into(),
        "docs/s1.miramark".into(),
    ];
    assert!(validate_required_project_structure(&complete).is_ok());

    let missing = vec!["manifest.json".into(), "project.json".into()];
    assert!(validate_required_project_structure(&missing).is_err());
}

#[test]
fn test_container_pack_and_unpack_roundtrip() {
    let temp = tempdir().expect("tempdir");
    let src_dir = temp.path().join("source_project");
    fs::create_dir_all(src_dir.join("docs")).expect("create docs");
    fs::create_dir_all(src_dir.join("codex/characters")).expect("create codex");

    fs::write(src_dir.join("project.json"), r#"{"title":"Mein Roman"}"#).unwrap();
    fs::write(src_dir.join("binder.json"), r#"{"nodes":[]}"#).unwrap();
    fs::write(
        src_dir.join("docs/scene-001.miramark"),
        "Erstes Kapitel mit Text.",
    )
    .unwrap();
    fs::write(
        src_dir.join("codex/characters/char-1.json"),
        r#"{"name":"Arthur"}"#,
    )
    .unwrap();

    let archive_file = temp.path().join("Mein Roman.miranovel");

    // 1. Packen
    let manifest =
        ContainerWriter::write_from_dir(&src_dir, &archive_file, "Mein Roman").expect("pack");
    assert_eq!(manifest.project_title, "Mein Roman");
    assert_eq!(manifest.file_count, 4);

    // 2. Inspizieren ohne Entpacken
    let (header, insp_manifest) =
        ContainerReader::inspect_file(&archive_file).expect("inspect file");
    assert_eq!(&header.magic, b"MIRANOVEL");
    assert_eq!(header.header_crc, header.compute_checksum());
    assert_eq!(insp_manifest.project_title, "Mein Roman");

    // 3. Entpacken in neues Ziel
    let extract_dir = temp.path().join("extracted_project");
    let ext_manifest = ContainerReader::unpack_file(&archive_file, &extract_dir).expect("unpack");
    assert_eq!(ext_manifest.project_title, "Mein Roman");

    // 4. Prüfen, ob alle Dateien exakt übereinstimmen
    assert_eq!(
        fs::read_to_string(extract_dir.join("project.json")).unwrap(),
        r#"{"title":"Mein Roman"}"#
    );
    assert_eq!(
        fs::read_to_string(extract_dir.join("binder.json")).unwrap(),
        r#"{"nodes":[]}"#
    );
    assert_eq!(
        fs::read_to_string(extract_dir.join("docs/scene-001.miramark")).unwrap(),
        "Erstes Kapitel mit Text."
    );
    assert_eq!(
        fs::read_to_string(extract_dir.join("codex/characters/char-1.json")).unwrap(),
        r#"{"name":"Arthur"}"#
    );
}
