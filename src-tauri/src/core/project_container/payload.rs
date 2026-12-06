use super::error::{ContainerError, ContainerResult};
use std::io::{self, Read, Seek, SeekFrom};

/// Kapselt den ZIP-Payload-Bereich einer .miranovel-Datei als isolierten Stream.
///
/// Bietet eine virtuelle Sicht auf den Bereich `[start_offset .. start_offset + length]`,
/// sodass Bibliotheken wie `zip::ZipArchive` die eingebetteten ZIP-Daten ab virtuellem
/// Byte 0 standardkonform lesen und anspringen können.
pub struct PayloadReader<R> {
    inner: R,
    start_offset: u64,
    length: u64,
    position: u64,
}

impl<R: Read + Seek> PayloadReader<R> {
    pub fn new(mut inner: R, start_offset: u64, length: u64) -> ContainerResult<Self> {
        let stream_len = inner.seek(SeekFrom::End(0))?;
        if start_offset + length > stream_len {
            return Err(ContainerError::PayloadOutOfBounds {
                offset: start_offset,
                length,
            });
        }
        inner.seek(SeekFrom::Start(start_offset))?;
        Ok(Self {
            inner,
            start_offset,
            length,
            position: 0,
        })
    }

    pub fn length(&self) -> u64 {
        self.length
    }

    pub fn position(&self) -> u64 {
        self.position
    }

    pub fn into_inner(self) -> R {
        self.inner
    }
}

impl<R: Read + Seek> Read for PayloadReader<R> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        if self.position >= self.length {
            return Ok(0);
        }
        let remaining = self.length - self.position;
        let to_read = (buf.len() as u64).min(remaining) as usize;
        let bytes_read = self.inner.read(&mut buf[..to_read])?;
        self.position += bytes_read as u64;
        Ok(bytes_read)
    }
}

impl<R: Read + Seek> Seek for PayloadReader<R> {
    fn seek(&mut self, pos: SeekFrom) -> io::Result<u64> {
        let new_pos: i64 = match pos {
            SeekFrom::Start(p) => p as i64,
            SeekFrom::End(p) => self.length as i64 + p,
            SeekFrom::Current(p) => self.position as i64 + p,
        };

        if new_pos < 0 {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                "Seek vor den Anfang des Payloads nicht möglich",
            ));
        }

        let target = new_pos as u64;
        let clamped = target.min(self.length);
        let actual_seek = self.start_offset + clamped;
        self.inner.seek(SeekFrom::Start(actual_seek))?;
        self.position = clamped;
        Ok(self.position)
    }
}
