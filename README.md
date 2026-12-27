# Akashianse

CLI untuk menemukan kandidat mint ERC-721 langsung dari chain, menilai risikonya, dan mensimulasikan mint free sebelum broadcast.

## Perintah utama

    npm install
    Copy-Item .env.example .env
    npm start

Tanpa argumen, program utama membuka interactive CLI menu. Menu menyediakan scan ERC721, analisis kontrak, drops, simulasi mint, policy, status, logs, dan kill switch. Untuk otomasi atau menjalankan satu fitur langsung, gunakan command berikut:

    npm start -- scan --chain base --blocks 1 --interval 5000 --free-only --json
    npm start -- scan --once 0x... --chain eth --json
    npm start -- watch scan --chain eth --blocks 2 --interval 5000 --free-only

Jaringan yang didukung hanya Ethereum Mainnet, BSC, Base, dan Robinhood Chain. RPC dan API key dibaca dari `.env` (`AKASHIANSE_RPC_ETH`, `AKASHIANSE_RPC_BSC`, `AKASHIANSE_RPC_BASE`, `AKASHIANSE_RPC_ROBINHOOD`, dan `OPENSEA_API_KEY`). `.env` di-ignore oleh git; jangan masukkan secret ke source code.

`scan` adalah realtime: proses berjalan terus dan mencetak setiap transaksi mint ERC721 baru saat block terdeteksi. `--blocks` hanya menentukan backlog awal; `--interval` menentukan polling RPC. Gunakan Ctrl+C untuk berhenti. `--once` dipakai untuk snapshot atau analisis satu contract.

Scanner membaca event Transfer dari zero address, memeriksa ERC-165 IERC721, ABI Blockscout, status sale/pause, supply, dan fungsi mencurigakan termasuk petunjuk proxy EIP-1967.

    npm start -- drops live --api-key ... --free-only
    npm start -- drops upcoming --api-key ... --free-only --json
    npm start -- watch drops --api-key ... --free-only --interval 10000

Drops menampilkan jadwal public mint, harga, batas per wallet, dan status live. Dengan auto-mint, CLI hanya mencoba drop free yang sudah live pada chain pilihan, menjalankan inspeksi ABI dan simulasi normal, kemudian hanya broadcast jika semua pengaman lolos. Kontrak hanya dicoba sekali per sesi; gunakan allowlist untuk produksi. CLI tidak menebak calldata dari metadata OpenSea.

    npm start -- mint test --contract 0x... --wallet 0x... --function freeMint --quantity 1 --chain base
    npm start -- mint run --contract 0x... --private-key 0x... --function freeMint --quantity 1 --chain base --gas-limit 250000 --execute

Mint hanya menerima fungsi ABI terverifikasi yang dikenal. ETH selalu 0, simulasi wajib, dan approval atau setApprovalForAll tidak pernah dipanggil. Gunakan burner wallet.

    npm start -- status
    npm start -- logs --tail 50 --json
    npm start -- kill on
    npm start -- kill off

Address registry disimpan sebagai JSON di `config/registry/whitelist.json` dan `config/registry/blacklist.json`; tidak ada address whitelist/blacklist di source code. Whitelist saat ini hanya berisi SeaDrop dengan label `SeaDrop` dan nama contract `SeaDrop`. Blacklist selalu menang.

    npm start -- label show 0x...
    npm start -- label set 0x... --add custom --reason "manual review"
    npm start -- policy check 0x... --json

Aksi tercatat ke .akashianse/actions.jsonl tanpa private key. Gunakan allowlist atau denylist untuk membatasi kontrak.
