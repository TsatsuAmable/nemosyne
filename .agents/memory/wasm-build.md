# Rust/WASM build

Authority and handle-lifetime rules belong to the [engineering contract](../../AGENTS.md). Commands and build behaviour belong to [`package.json`](../../package.json) and [`scripts/build-wasm.mjs`](../../scripts/build-wasm.mjs); check those before use.

- Dev build: `npm run wasm:dev` (uses project-pinned `wasm-pack` from devDependencies).
- Release build: `npm run wasm` (also runs as part of `npm run build`).
- Toolchain is pinned in `rust-toolchain.toml`; the `wasm32-unknown-unknown` target is required (`rustup target add wasm32-unknown-unknown`).
