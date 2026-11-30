# ElfMap — ELF Binary Inspector

![ElfMap Preview](https://raw.githubusercontent.com/Mo-Hakeem/elfmap-viewer/main/screenshots/preview.png)

A zero-dependency custom editor for VS Code that inspects **ELF32**, **ELF64** (little & big endian), and **Unix `.a` static archives** without requiring `readelf` or `objdump` on your `PATH`.

---

## Key Features

- **Target, Flash & RAM Summary** — displays architecture (`ARM`, `AArch64`, `RISC-V`, `x86`, `x86-64`, `MIPS`, `PowerPC`, `AVR`, `Xtensa`, `TI C2000`, `TI MSP430`, `TI PRU`, `Infineon TriCore`, `Renesas V850/RH850`, `SuperH`, `eBPF`), endianness, entry point, **`.ARM.attributes`** (CPU / FPU / float ABI), **`.note.gnu.build-id`**, File SHA-256, and computed **Flash** (`text + rodata + data`) and **RAM** (`data + bss`) totals.
- **Compare Baseline (`Compare Baseline`)** — compare against a previous `.elf` / `.axf` / `.out` to see `+delta / -delta` bytes on Flash, RAM, and every section.
- **Sections** — sortable table of all section headers (`Addr`, `Offset`, `Size`, `Flags`, `Type`) with visual share bars and a **Hide debug & empty** toggle.
- **Symbols** — searchable, sortable `.symtab` / `.dynsym` table (`Address`, `Size`, `Type`, `Bind`, `Section`, `Name`).
- **Program Headers** — `PT_LOAD` and other segments with `VAddr`, `PAddr`, `FileSz`, `MemSz`, and `R/W/X` flags.
- **Strings** — printable ASCII strings extracted from allocatable sections with their target virtual address.
- **Static Archives (`.a`)** — lists all member `.o` files, sizes, and exported symbols.
- **Export & Copy** — **Export CSV**, **Export JSON**, **Click-to-Copy** addresses/names, and automatic reload when rebuilt on disk.

---

## Supported File Extensions

| Extension | Handling |
|---|---|
| `.elf`, `.axf` | Opens in **ElfMap** by default |
| `.out`, `.o`, `.so`, `.a` | Available via **Open With... → ELF Inspector** |

---

## EmbeddedMap Suite

Part of the **EmbeddedMap Pack** (`MohamedHakeem.embeddedmap-pack`):
- **HexMap** (`hexmap-viewer`) · **LinkMap** (`linkmap-ld`) · **MemMap** (`ldmap-syntax`) · **ElfMap** (`elfmap-viewer`) · **LinMap** (`ldf-syntax-analyzer`) · **CanMap** (`canmap-dbc`) · **StackMap** (`stackmap-su`) · **SvdMap** (`svdmap-svd`)

## License

MIT — see [LICENSE](LICENSE).
