from pathlib import Path
from uuid import uuid4

import boto3
from botocore.client import Config

from app.core.config import settings

LOCAL_UPLOAD_DIR = Path("uploads")


class R2Service:
    """Uploads garment originals and cutouts to Cloudflare R2 (or local storage in dev)."""

    def __init__(self) -> None:
        self.configured = bool(
            settings.r2_account_id
            and settings.r2_access_key_id
            and settings.r2_secret_access_key
        )
        self._client = None
        if self.configured:
            self._client = boto3.client(
                "s3",
                endpoint_url=f"https://{settings.r2_account_id}.r2.cloudflarestorage.com",
                aws_access_key_id=settings.r2_access_key_id,
                aws_secret_access_key=settings.r2_secret_access_key,
                config=Config(signature_version="s3v4"),
                region_name="auto",
            )

    def upload_bytes(
        self,
        data: bytes,
        folder: str = "garments",
        extension: str = "png",
        content_type: str = "image/png",
    ) -> str:
        key = f"{folder}/{uuid4().hex}.{extension.lstrip('.')}"

        if self._client is not None:
            self._client.put_object(
                Bucket=settings.r2_bucket_name,
                Key=key,
                Body=data,
                ContentType=content_type,
            )
            base = (settings.r2_public_base_url or "").rstrip("/")
            return f"{base}/{key}" if base else key

        target_path = LOCAL_UPLOAD_DIR / key
        target_path.parent.mkdir(parents=True, exist_ok=True)
        target_path.write_bytes(data)
        return f"/uploads/{key}"


r2_service = R2Service()
