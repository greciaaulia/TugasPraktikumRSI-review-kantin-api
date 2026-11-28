USE review_kantin;
GO

-- Penjaga: UPDATE dan DELETE pada AUDIT_LOGS selalu ditolak
CREATE OR ALTER TRIGGER dbo.TR_AUDIT_LOGS_AppendOnly
ON dbo.AUDIT_LOGS
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    THROW 50010, 'AUDIT_LOGS bersifat append-only.', 1;
END;
GO

-- Cabut izin ubah dan hapus dari user aplikasi (INSERT dan SELECT tetap boleh)
DENY UPDATE, DELETE ON dbo.AUDIT_LOGS TO praktikum_user;
GO