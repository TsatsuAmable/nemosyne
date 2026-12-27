# QCA6-A1 governed synthetic fixtures

Verbatim bytes from [nemosyne-data](https://github.com/TsatsuAmable/nemosyne-data/tree/c5682db2fd64dad1845018ca39cda47b2323de31) at commit `c5682db2fd64dad1845018ca39cda47b2323de31`,
catalogue `manifests/catalog.json`, dataset version 0.1.0. All are project-generated
synthetic fixtures (catalogue licence declaration), not third-party or personal data.

| Local file | Source path | SHA-256 |
|---|---|---|
| smoke.csv | data/synthetic/binned-density-family/smoke.csv | 9cee930cf858eb8abe8d2a8b42bbb72dcaa32ea13802de1efec86c196198e78a |
| row-permuted.csv | data/metamorphic/binned-density-family/row-permuted.csv | 82383562240d448d4ad96a28a4abacd5ae0df54e1f70489e5e4768270a519399 |
| irrelevant-column.csv | data/metamorphic/binned-density-family/irrelevant-column.csv | 4351fb2f33527a5ba63c8e97315423ba8853ddd36284d6bf123a97cf477e1bf7 |

The original and permutation have two groups of 500 rows, at (-10, 0)
and (10, 0). The irrelevant-column trial preserves those occupancies, not
necessarily all analytical identities. The host never reads a caller-supplied path.
