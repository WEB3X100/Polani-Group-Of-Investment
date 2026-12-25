"""Check exported shell footprints against the 1060 px civil-sheet reference."""
import json
import math
from pathlib import Path
import struct
import unittest

ASSETS = Path(__file__).resolve().parents[1] / "assets/flagship"
CORNERS = {
    "Building_1": [(344, 634), (779, 634), (779, 478), (344, 478)],
    "Building_2": [(216, 634), (315, 634), (315, 477), (267, 442), (216, 509)],
}


class FlagshipPlanTest(unittest.TestCase):
    def test_registered_footprints(self):
        for filename in ("center.glb", "site.glb"):
            data = (ASSETS / filename).read_bytes()
            json_length = struct.unpack_from("<I", data, 12)[0]
            document = json.loads(data[20:20 + json_length])
            binary = memoryview(data)[28 + json_length:]
            roots = document["scenes"][document["scene"]]["nodes"]
            for shell, corners in CORNERS.items():
                with self.subTest(filename=filename, shell=shell):
                    node = next(document["nodes"][i] for i in roots if document["nodes"][i]["name"] == shell)
                    primitives = document["meshes"][node["mesh"]]["primitives"]
                    walls = next(p for p in primitives if document["materials"][p["material"]]["name"] == "wall")
                    accessor = document["accessors"][walls["attributes"]["POSITION"]]
                    view = document["bufferViews"][accessor["bufferView"]]
                    start = view["byteOffset"]
                    vertices = struct.iter_unpack("<fff", binary[start:start + view["byteLength"]])
                    sheet = [(550 - x / .0092, 503 - z / .0092) for x, y, z in vertices if abs(y) < .00001]
                    for corner in corners:
                        # Allow two pixels for line thickness and offset piers.
                        self.assertLess(min(math.dist(corner, point) for point in sheet), 2.1)


if __name__ == "__main__":
    unittest.main()
