from datetime import date
from typing import Any

from app.schemas.schemas import PackingItemSchema


class PackingEngine:
    """Builds a minimal capsule packing list maximizing outfit permutations for a trip."""

    CATEGORY_QUOTAS = {
        "outerwear": 1,
        "top": 3,
        "bottom": 2,
        "dress": 1,
        "shoes": 2,
        "bag": 1,
        "accessory": 1,
    }

    def generate_capsule(
        self,
        garments: list[dict[str, Any]],
        start_date: str,
        end_date: str,
    ) -> tuple[list[PackingItemSchema], int]:
        days = self._trip_days(start_date, end_date)
        scale = 1 if days <= 5 else 2

        selected: list[PackingItemSchema] = []
        counts: dict[str, int] = {}

        for garment in garments:
            cat = garment.get("category", "top")
            quota = self.CATEGORY_QUOTAS.get(cat, 1) * (scale if cat in ("top", "bottom") else 1)
            if counts.get(cat, 0) < quota:
                counts[cat] = counts.get(cat, 0) + 1
                selected.append(
                    PackingItemSchema(
                        garment_id=str(garment["id"]),
                        packed=False,
                        role=self._role_for(cat),
                    )
                )

        tops = max(counts.get("top", 0), 1)
        bottoms = max(counts.get("bottom", 0), 1)
        dresses = counts.get("dress", 0)
        capsule_outfits = tops * bottoms + dresses
        return selected, max(capsule_outfits, len(selected))

    def _trip_days(self, start_date: str, end_date: str) -> int:
        try:
            start = date.fromisoformat(start_date)
            end = date.fromisoformat(end_date)
            return max((end - start).days + 1, 1)
        except ValueError:
            return 4

    def _role_for(self, category: str) -> str:
        roles = {
            "outerwear": "Terceira peça versátil",
            "top": "Base combinável",
            "bottom": "Parte de baixo chave",
            "dress": "Peça única dia/noite",
            "shoes": "Calçado confortável",
            "bag": "Bolsa principal",
            "accessory": "Toque final",
        }
        return roles.get(category, "Item cápsula")


packing_engine = PackingEngine()
