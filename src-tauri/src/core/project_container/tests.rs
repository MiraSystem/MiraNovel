use super::error::ContainerError;
use super::header::{
    CONTAINER_TYPE_PROJECT, CURRENT_CONTAINER_VERSION, CURRENT_FORMAT_VERSION, ContainerHeader,
    FLAG_COMPRESSED, HEADER_SIZE, MAGIC_BYTES, compute_crc32,
};
use super::manifest::{CURRENT_MANIFEST_VERSION, ContainerManifest};
use std::io::Cursor;

#[test]
fn test_crc32_standard_check() {
    let check = compute_crc32(b"123456789");
    assert_eq!(check, 0xCBF4_3926);
}

#[test]
fn test_header_creation_and_fields() {
    let payload_len = 1024 * 1024;
    let header = ContainerHeader::new(payload_len);

    assert_eq!(&header.magic, MAGIC_BYTES);
    assert_eq!(header.container_type, CONTAINER_TYPE_PROJECT);
    assert_eq!(header.format_version, CURRENT_FORMAT_VERSION);
    assert_eq!(header.container_version, CURRENT_CONTAINER_VERSION);
    assert_eq!(header.flags, FLAG_COMPRESSED);
    assert_eq!(header.payload_offset, HEADER_SIZE as u64);
    assert_eq!(header.payload_length, payload_len);
    assert_ne!(header.header_crc, 0);
    assert_eq!(header.reserved, [0u8; 4]);
    assert!(header.validate().is_ok());
}

#[test]
fn test_header_serialization_roundtrip() {
    let header = ContainerHeader::new(45678);
    let bytes = header.to_bytes();
    assert_eq!(bytes.len(), HEADER_SIZE);

    let parsed = ContainerHeader::from_bytes(&bytes).expect("Header parse failed");
    assert_eq!(header, parsed);
}

#[test]
fn test_header_stream_read_write() {
    let header = ContainerHeader::new(88888);
    let mut buffer = Vec::new();
    header.write_to(&mut buffer).expect("Write header failed");
    assert_eq!(buffer.len(), HEADER_SIZE);

    let mut cursor = Cursor::new(buffer);
    let parsed = ContainerHeader::read_from(&mut cursor).expect("Read header failed");
    assert_eq!(header, parsed);
}

#[test]
fn test_header_rejects_corrupted_crc() {
    let header = ContainerHeader::new(12345);
    let mut bytes = header.to_bytes();

    // Corrupt one payload byte in header
    bytes[24] ^= 0xFF;
    let err = ContainerHeader::from_bytes(&bytes).unwrap_err();
    assert!(matches!(err, ContainerError::InvalidHeaderCrc));

    // Corrupt the CRC field itself
    let mut bytes2 = header.to_bytes();
    bytes2[32] ^= 0x01;
    let err2 = ContainerHeader::from_bytes(&bytes2).unwrap_err();
    assert!(matches!(err2, ContainerError::InvalidHeaderCrc));
}

#[test]
fn test_header_rejects_invalid_magic() {
    let header = ContainerHeader::new(500);
    let mut bytes = header.to_bytes();
    bytes[0..4].copy_from_slice(b"PK\x03\x04"); // Zip magic
    let err = ContainerHeader::from_bytes(&bytes).unwrap_err();
    assert!(matches!(err, ContainerError::InvalidMagic));

    let truncated = [0u8; 20];
    let err_trunc = ContainerHeader::from_bytes(&truncated).unwrap_err();
    assert!(matches!(err_trunc, ContainerError::InvalidMagic));
}

#[test]
fn test_header_rejects_unsupported_versions() {
    let mut header = ContainerHeader::new(100);
    header.format_version = 999;
    header.header_crc = header.compute_checksum();
    let bytes = header.to_bytes();
    let err = ContainerHeader::from_bytes(&bytes).unwrap_err();
    assert!(matches!(err, ContainerError::UnsupportedFormatVersion(999)));

    let mut header2 = ContainerHeader::new(100);
    header2.container_version = 888;
    header2.header_crc = header2.compute_checksum();
    let bytes2 = header2.to_bytes();
    let err2 = ContainerHeader::from_bytes(&bytes2).unwrap_err();
    assert!(matches!(
        err2,
        ContainerError::UnsupportedContainerVersion(888)
    ));
}

#[test]
fn test_header_rejects_invalid_offset() {
    let mut header = ContainerHeader::new(100);
    header.payload_offset = 10; // Must be >= HEADER_SIZE (40)
    header.header_crc = header.compute_checksum();
    let bytes = header.to_bytes();
    let err = ContainerHeader::from_bytes(&bytes).unwrap_err();
    assert!(matches!(err, ContainerError::PayloadOutOfBounds { .. }));
}

#[test]
fn test_manifest_roundtrip() {
    let manifest = ContainerManifest::new("Mein Meisterwerk", 12, 45000, 270000);
    assert_eq!(manifest.project_title, "Mein Meisterwerk");
    assert_eq!(manifest.manifest_version, CURRENT_MANIFEST_VERSION);
    assert_eq!(manifest.file_count, 12);
    assert_eq!(manifest.total_word_count, 45000);
    assert_eq!(manifest.total_char_count, 270000);

    let json_bytes = manifest.to_json_bytes().expect("Manifest serialize failed");
    let parsed =
        ContainerManifest::from_json_slice(&json_bytes).expect("Manifest deserialize failed");
    assert_eq!(manifest, parsed);
}
