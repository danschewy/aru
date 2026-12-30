"""Keep the optional captions behind the lettering in the full and web editions of Mi-gu."""

import struct


def optional_captions(file):
    """Some MOV muxers enable the first text track even with disposition 0.

    The lyric and its translation are already drawn above the notes. Leave
    the separate text track selectable without covering the moving score.
    """
    with file.open("r+b") as mp4:

        def find(parent, kind):
            pos, end = parent
            while pos + 8 <= end:
                mp4.seek(pos)
                size, typ = struct.unpack(">I4s", mp4.read(8))
                if size < 8 or pos + size > end:
                    raise ValueError("Unexpected box size while muxing " + str(file))
                if typ == kind:
                    yield pos + 8, pos + size
                pos += size

        moov = next(find((0, file.stat().st_size), b"moov"))
        for track in find(moov, b"trak"):
            media = next(find(track, b"mdia"))
            handler = next(find(media, b"hdlr"))[0]
            mp4.seek(handler + 8)
            if mp4.read(4) in (b"sbtl", b"text", b"subt"):
                flags = next(find(track, b"tkhd"))[0] + 3
                mp4.seek(flags)
                value = mp4.read(1)[0]
                mp4.seek(flags)
                mp4.write(bytes([value & ~1]))
                return
        raise ValueError("Missing caption track")
