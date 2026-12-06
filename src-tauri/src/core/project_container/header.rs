use super::error::{ContainerError, ContainerResult};
use std::io::{Read, Write};

pub const MAGIC_BYTES: &[u8; 9] = b"MIRANOVEL";
pub const CONTAINER_TYPE_PROJECT: u8 = 1;
pub const HEADER_SIZE: usize = 40;
pub const CURRENT_FORMAT_VERSION: u16 = 1;
pub const CURRENT_CONTAINER_VERSION: u16 = 1;

pub const FLAG_COMPRESSED: u16 = 1 << 0;
pub const FLAG_ENCRYPTED: u16 = 1 << 1;

/// Berechnet die Standard-CRC32-Prüfsumme (IEEE 802.3).
pub fn compute_crc32(data: &[u8]) -> u32 {
    let mut crc = 0xFFFF_FFFFu32;
    for &byte in data {
        crc ^= byte as u32;
        for _ in 0..8 {
            let mask = (crc & 1).wrapping_neg();
            crc = (crc >> 1) ^ (0xEDB8_8320 & mask);
        }
    }
    !crc
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ContainerHeader {
    pub magic: [u8; 9],
    pub container_type: u8,
    pub format_version: u16,
    pub container_version: u16,
    pub flags: u16,
    pub payload_offset: u64,
    pub payload_length: u64,
    pub header_crc: u32,
    pub reserved: [u8; 4],
}

impl ContainerHeader {
    pub fn new(payload_length: u64) -> Self {
        let mut header = Self {
            magic: *MAGIC_BYTES,
            container_type: CONTAINER_TYPE_PROJECT,
            format_version: CURRENT_FORMAT_VERSION,
            container_version: CURRENT_CONTAINER_VERSION,
            flags: FLAG_COMPRESSED,
            payload_offset: HEADER_SIZE as u64,
            payload_length,
            header_crc: 0,
            reserved: [0u8; 4],
        };
        header.header_crc = header.compute_checksum();
        header
    }

    pub(crate) fn compute_checksum(&self) -> u32 {
        let mut buf = [0u8; 32];
        buf[0..9].copy_from_slice(&self.magic);
        buf[9] = self.container_type;
        buf[10..12].copy_from_slice(&self.format_version.to_le_bytes());
        buf[12..14].copy_from_slice(&self.container_version.to_le_bytes());
        buf[14..16].copy_from_slice(&self.flags.to_le_bytes());
        buf[16..24].copy_from_slice(&self.payload_offset.to_le_bytes());
        buf[24..32].copy_from_slice(&self.payload_length.to_le_bytes());
        compute_crc32(&buf)
    }

    pub fn to_bytes(&self) -> [u8; HEADER_SIZE] {
        let mut bytes = [0u8; HEADER_SIZE];
        bytes[0..9].copy_from_slice(&self.magic);
        bytes[9] = self.container_type;
        bytes[10..12].copy_from_slice(&self.format_version.to_le_bytes());
        bytes[12..14].copy_from_slice(&self.container_version.to_le_bytes());
        bytes[14..16].copy_from_slice(&self.flags.to_le_bytes());
        bytes[16..24].copy_from_slice(&self.payload_offset.to_le_bytes());
        bytes[24..32].copy_from_slice(&self.payload_length.to_le_bytes());
        bytes[32..36].copy_from_slice(&self.header_crc.to_le_bytes());
        bytes[36..40].copy_from_slice(&self.reserved);
        bytes
    }

    pub fn from_bytes(bytes: &[u8]) -> ContainerResult<Self> {
        if bytes.len() < HEADER_SIZE {
            return Err(ContainerError::InvalidMagic);
        }

        let mut magic = [0u8; 9];
        magic.copy_from_slice(&bytes[0..9]);

        let container_type = bytes[9];

        let format_version = u16::from_le_bytes([bytes[10], bytes[11]]);
        let container_version = u16::from_le_bytes([bytes[12], bytes[13]]);
        let flags = u16::from_le_bytes([bytes[14], bytes[15]]);

        let payload_offset = u64::from_le_bytes(bytes[16..24].try_into().unwrap());
        let payload_length = u64::from_le_bytes(bytes[24..32].try_into().unwrap());
        let header_crc = u32::from_le_bytes(bytes[32..36].try_into().unwrap());

        let mut reserved = [0u8; 4];
        reserved.copy_from_slice(&bytes[36..40]);

        let header = Self {
            magic,
            container_type,
            format_version,
            container_version,
            flags,
            payload_offset,
            payload_length,
            header_crc,
            reserved,
        };

        header.validate()?;
        Ok(header)
    }

    pub fn validate(&self) -> ContainerResult<()> {
        if &self.magic != MAGIC_BYTES {
            return Err(ContainerError::InvalidMagic);
        }

        if self.format_version > CURRENT_FORMAT_VERSION {
            return Err(ContainerError::UnsupportedFormatVersion(
                self.format_version,
            ));
        }

        if self.container_version > CURRENT_CONTAINER_VERSION {
            return Err(ContainerError::UnsupportedContainerVersion(
                self.container_version,
            ));
        }

        let expected_crc = self.compute_checksum();
        if self.header_crc != expected_crc {
            return Err(ContainerError::InvalidHeaderCrc);
        }

        if self.payload_offset < HEADER_SIZE as u64 {
            return Err(ContainerError::PayloadOutOfBounds {
                offset: self.payload_offset,
                length: self.payload_length,
            });
        }

        Ok(())
    }

    pub fn read_from<R: Read>(reader: &mut R) -> ContainerResult<Self> {
        let mut buf = [0u8; HEADER_SIZE];
        reader.read_exact(&mut buf)?;
        Self::from_bytes(&buf)
    }

    pub fn write_to<W: Write>(&self, writer: &mut W) -> ContainerResult<()> {
        let bytes = self.to_bytes();
        writer.write_all(&bytes)?;
        Ok(())
    }
}
