# ElfMap (`elfmap-viewer`) — Code & Feature Review (`v0.4.0`)

A technical review of **ElfMap — ELF Binary Inspector** (`elf_viewer_ext` v0.4.0) covering **code/UX findings** and **recommended new features**.

---

## 1. Findings (Bugs, Edge Cases & Improvements)

### 1.1 64-bit address truncation in webview `hex()` & precision loss in `u64()`
- **Where:** `src/webview.ts` (lines 179–181); `src/parser.ts` (line 363)
- **What happens:** `hex(n)` uses `(n >>> 0)`, silently truncating the upper 32 bits of ELF64 addresses, offsets, and alignments; `u64()` converts `BigInt` to `Number`, losing precision above `Number.MAX_SAFE_INTEGER`.
- **Fix:** Pass/format 64-bit values safely without `>>> 0` truncation.

### 1.2 BSD-style `.a` archive member ELF parsing bug (`#1/` long names)
- **Where:** `src/parser.ts` (lines 270–272, 297)
- **What happens:** For BSD `#1/<len>` long archive member names, the filename bytes sit at the start of `memberBuf`, but `src/parser.ts:297` checks `memberBuf[0] === 0x7f` and passes the unshifted `memberBuf` into `parseElf(memberBuf)` instead of `memberBuf.subarray(nLen)`.
- **Fix:** Slice `memberBuf.subarray(nLen)` before checking ELF magic and calling `parseElf()`.

### 1.3 Missing ELF extended section numbering (`e_shnum == 0`, `SHN_XINDEX`)
- **Where:** `src/parser.ts` (lines 379–380, 463, 526–530)
- **What happens:** `eShnum`, `eShstrndx`, and symbol `stShndx` are read strictly as 16-bit values without handling `eShnum === 0` (actual count in section 0 `sh_size`), `eShstrndx === 0xffff` (in section 0 `sh_link`), or `stShndx === 0xffff` (`SHT_SYMTAB_SHNDX`). Firmware builds with `-ffunction-sections -fdata-sections` exceeding 65,280 sections will break or misattribute symbols.
- **Fix:** Implement standard ELF extended section header indexing.

### 1.4 Hardcoded 2,000-item caps & CSV export ignoring active tab/filter
- **Where:** `src/parser.ts` (lines 546, 565, 571); `src/webview.ts` (lines 294, 304, 340, 342, 401–405)
- **What happens:**
  - String extraction stops at 2,000 items across sections, dropping later strings in `.rodata`/`.data`.
  - `Symbols` and `Strings` UI tables truncate at 2,000 rows with no pagination / "Show more" control.
  - `#expCsvBtn` always exports `DATA.sections` regardless of the active tab (`Symbols`, `Program Headers`, `Strings`), search query, or baseline deltas.
- **Fix:** Add pagination/lazy rendering for Symbols/Strings and export the currently active/filtered tab.

### 1.5 Minimal test coverage & watcher/error-HTML edge cases
- **Where:** `test/parser.test.js` (lines 1–3); `src/extension.ts` (lines 43–44, 89–93); `src/parser.ts` (`decodeArmAttributes`, lines 227–237)
- **What happens:**
  - `test/parser.test.js` only runs 2 basic fixture checks (no tests for ELF64, big-endian, BSD `.a`, extended sections, or malformed ELFs).
  - Error HTML injects unescaped `String(err)`, `watcher` does not handle `onDidDelete`, and `decodeArmAttributes` only handles tags `4, 5, 67` as strings.

---

## 2. Recommended New Features

1. **Linker Memory Region Budget Overlay**: Load a `.ld` script or region config (`FLASH`, `RAM`, `ITCM`/`DTCM`, `CCMRAM`) to render % capacity bars and flag LMA vs. VMA mismatches (`PT_LOAD` `paddr != vaddr`).
2. **DWARF Compilation-Unit Bloat Breakdown & Jump-to-Source**: Parse `.debug_info`/`.debug_line` (when unstripped) to aggregate Flash/RAM usage per `.c`/`.cpp`/`.o` translation unit and jump from a symbol to its source file/line.
3. **C++ / Rust Symbol Demangling + Symbol-Level Baseline Diff**: Built-in Itanium C++/Rust demangler and symbol-level `Compare Baseline` diff (Added / Removed / Grown / Shrunk symbols, not just section totals).
4. **Vector Table & Startup Sanity Checks**: Detect `.isr_vector`/`.vectors`, decode initial SP and IRQ handlers, and warn on missing ARM Thumb bits, unaligned vector tables, or `RWX` `PT_LOAD` segments.
5. **Cross-Reference with `.su` Stack Usage & Optional Disassembly**: Show GCC `.su` stack frame size alongside symbols and optionally invoke toolchain `objdump` for inline disassembly.

---

## 3. Suggested Priority Order

| Priority | Item | Effort | Impact |
| :--- | :--- | :--- | :--- |
| **P0** | Fix BSD `.a` `#1/` offset & 64-bit `hex()` truncation | Small | Fixes real `.a` & ELF64 bugs |
| **P0** | Tab-aware CSV export + HTML-escape error output | Small | Immediate UX & safety fix |
| **P1** | Support `SHN_XINDEX` / `e_shnum == 0` + expand `test/parser.test.js` | Small–Medium | Supports large `-ffunction-sections` builds |
| **P1** | Paginate Symbols/Strings beyond 2,000 rows | Small | No hidden symbols/strings |
| **P2** | C++/Rust demangling + symbol-level Baseline Diff | Medium | High daily firmware value |
| **P3** | `.ld` memory budget overlay + DWARF bloat treemap | Medium–Large | Full binary size analysis |
