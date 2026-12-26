# Nemosyne on Mac and Quest

Distributed analysis and optional remote rendering

**Architecture proposal v0.1 · 25 December 2026**

Target hardware is an M1 MacBook Pro with 16 GB of memory and a Meta Quest 3S.

[Proposed RFC 0017](../rfcs/0017-mac-assisted-analysis.md) · [QCA6-A1 work item](../work/quest-compute/QCA6_MAC_ASSISTED_ANALYSIS.md) · [Live roadmap](../ROADMAP.md#next-work-and-ownership)

Only the A1 loopback comparison is in the next batch. The protocol, service and streaming paths below are proposals. Standalone remains the default.

## Contents

1. [Decision](#section-01)
2. [Where the XR session runs](#section-02)
3. [The Mac owns the dataset](#section-03)
4. [From selection to result](#section-04)
5. [Which results can be trusted](#section-05)
6. [Pair, disconnect and resume](#section-06)
7. [A test with a known answer](#section-07)
8. [Use OXRSys unchanged first](#section-08)
9. [Keep each image with its pose](#section-09)
10. [When a fork would help](#section-10)
11. [Measure the work that moved](#section-11)
12. [What to build first](#section-12)

<a id="section-01"></a>

## 01. Decision

Run the analysis on the Mac first. Keep the Quest in control of head movement, hands and stereo rendering. Test full rendering on the Mac separately, using an unchanged OXRSys runtime.

### The user experience

Open a dataset on the M1 MacBook Pro, pair a Quest 3S and step into the investigation. Turning your head changes the view immediately. Selecting a density cell asks the Mac for its members. If the link drops, you can still explore the last verified view. Standalone is the current Nemosyne path. The other modes are proposals.

| Mode | MacBook Pro M1, 16 GB | Meta Quest 3S |
|---|---|---|
| Standalone | No host required. Use as the control in every comparison. | Runs the existing Rust/WASM, Moneta, Three.js and WebXR path. |
| Assisted | Owns the dataset, analytical worker and representation decisions. Sends a bounded view. | Runs the existing browser renderer, tracking, local selection and view cache. |
| Streamed | Also draws both eyes and submits frames to OXRSys through a native adapter. | Runs the OXRSys native client for tracking, decoding and presentation. |

### Why these are separate decisions

The October engineering run averaged **4.41 fps** with 100,000 visible nodes and about 2.4 million triangles per frame. It did not isolate the limiting component. Moving a query to the Mac can reduce memory and analysis time while leaving the same expensive scene on the headset.

The validation system rejected the run because its summary omitted the device target. Its load timer measured dispatch instead of completion. Later geometry changes still need a matched physical comparison. Use fresh measurements before choosing a default.

> **First decision**
>
> Build one read-only density investigation. Require the same result and provenance locally and remotely. Consider streaming only when a useful, bounded scene still misses its frame budget.

**Sources**

[Roadmap](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/ROADMAP.md) · [Quest baseline](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/work/quest-compute/QCA0_BASELINE.md) · [Rendering changes](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/work/quest-compute/QCA4_WEBXR_RENDERING.md) · [OXRSys support](https://github.com/demonixis/oxrsys/blob/61bb451d0633ec3458fa0d18e835ab5c94386d3c/docs/support-matrix.md)

<a id="section-02"></a>

## 02. Where the XR session runs

WebXR gives a web page access to a headset through its browser. OpenXR lets a native application work with an XR runtime. Each can supply poses and frame timing. Moving work across machines requires an additional protocol.

```mermaid
flowchart TB
  subgraph A["Assisted"]
  direction LR
  M["Mac analytical service"] -->|View and detail| Q["Quest browser and WebXR"]
  Q -->|Selection or query| M
  end
  subgraph S["Streamed"]
  direction LR
  N["Mac renderer and OXRSys"] -->|Stereo video| T["Quest native client"]
  T -->|Pose and actions| N
  end
```

*The assisted path sends a view when the query changes. The streamed path needs a fresh stereo pair and matching pose throughout the session.*

### Why an OXRSys fork alone cannot run our web page

Chromium can translate WebXR calls to OpenXR on supported platforms. Its standard macOS build disables that backend. Installing OXRSys alone cannot give a web page access to the runtime. The maintainer explains this gap in issue 8.

| Question | Proposed answer |
|---|---|
| Keep the Quest browser? | Use assisted mode. Three.js continues to receive a real WebXR session from the Quest browser. |
| Use the Mac GPU for both eyes? | Use a native OpenXR application on the Mac. Adapt the Three.js scene to the predicted views supplied by OXRSys. |
| Receive video in the browser? | Treat a WebXR receiver as a separate experiment. It needs a browser-compatible transport and a working Mac renderer. |

> **Who drives each frame**
>
> With W3C WebXR, the browser calls the application’s animation callback with an XRFrame. With Khronos OpenXR, the native app calls xrWaitFrame for the predicted display time and xrEndFrame to submit its layers. Let one of these mechanisms drive the scene in each mode.

**Sources**

[W3C WebXR](https://www.w3.org/TR/webxr/) · [OpenXR timing](https://registry.khronos.org/OpenXR/specs/1.1/man/html/xrWaitFrame.html) · [Chromium integration](https://chromium.googlesource.com/chromium/src/%2Bshow/HEAD/device/vr/openxr/README.md) · [Build flags](https://github.com/chromium/chromium/blob/main/device/vr/buildflags/buildflags.gni) · [Issue 8](https://github.com/demonixis/oxrsys/issues/8#issuecomment-4754794955)

<a id="section-03"></a>

## 03. The Mac owns the dataset

Start with one user, one paired headset and one immutable dataset revision. The Mac opens a local file selected by the operator. The Quest receives an authorised description of that dataset and issues read-only requests.

### What changes in the code

| Boundary | Implementation decision |
|---|---|
| Mac service | Use TypeScript, the repository’s supported Node.js version and the existing ws package. Serve a built client and a dedicated /compute socket from the same origin. Keep peer collaboration and its signalling service separate. |
| Analytical worker | Run the existing Rust/WASM build in a Node worker thread. Extract a production entry point with explicit configuration and message handling. The test harness already loads this worker with test-only shims. |
| Dataset binding | Add a remote dataset descriptor to Atlas. Bind it to a host session with a schema, fingerprint, version and allowed fields. Keep all numeric WASM handles inside the kernel instance that created them. |
| Execution port | Implement RemoteAnalyticalPort for authorised semanticEmbodiment and semanticDetail calls only. Add an explicit remote branch to AnalyticalRuntimeOwner, which currently starts a local worker and kernel. |
| Representation | On the host, retain Moneta’s eligibility checks, model identity, decisions and abstentions. Return the bounded representation and its information losses. The headset draws it and resolves selections by semantic ID. |
| Evidence | Keep the investigation record and evidence on the host. Disable governed export in this pilot. Enable it only after the active host can issue verifiable receipts and a fresh runtime can replay the archive. |

### Prevent an accidental full copy

The current loader can call `dataset.toJSON()` when registration is missing. A remote descriptor must have no row array or serialisation path. Split local registration from remote attachment. Mark a dataset resident only after the host confirms its identity. On a miss, rebind or refuse.

> **Scope**
>
> Defer arbitrary filters, writes, multi-user editing, native Rust acceleration and GPU compute. The pilot reuses one analytical implementation so its outputs are directly comparable.

**Sources**

[AtlasCore](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/AtlasCore.ts) · [Runtime owner](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/vr/runtime/AnalyticalRuntimeOwner.ts) · [Node harness](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/tests/helpers/governedCaptureWorkerThread.ts) · [Worker](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/ports/analytical.worker.ts) · [Loader](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/dataset/SemanticEmbodimentLoader.ts) · [Dependencies](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/package.json)

<a id="section-04"></a>

## 04. From selection to result

Use a dedicated, versioned WebSocket protocol. Narrow the public operations to the current view and its members. The host constructs the internal worker requests from its own stored plan.

```mermaid
sequenceDiagram
    participant Q as Quest browser
    participant S as Mac service
    participant K as Rust worker
    Q->>Q: Highlight selected cell
    Q->>S: DETAIL with binding and request ID
    S->>K: Validate binding and query local handle
    K-->>S: Members or refusal
    S-->>Q: Project allowed fields and echo identity
    Q->>Q: Check selection then render or discard
```

*A highlight appears before the request leaves the Quest. The Mac can refuse a request without affecting head tracking or the committed view.*

### Proposed messages for protocol version 1

| Exchange | Required behaviour |
|---|---|
| HELLO / ACCEPT | After pairing, negotiate a common version, read permissions, build IDs and limits. Issue a session ID and host epoch. Reject incompatible peers before dataset binding. |
| BIND / BOUND | Open an operator-approved alias. Return a binding ID, fingerprint, dataset version, generation, kernel version, model identity and decision ID. Revoke the old binding on replacement. |
| VIEW / DETAIL | Send a unique request ID and the active binding. For detail, supply a target, offset and limit. For a single observation, request approved fields by name. Validate against the stored decision and field policy. |
| RESULT / REFUSED | Echo the request and binding identity. Include the existing typed payload or a typed refusal. Validate the inner envelope and current selection again before committing the view. |
| CANCEL / CLOSE | Stop queued work and invalidate the pending request. Discard late completions even when an executing kernel cannot be interrupted. Release the binding on close. |

**Sources**

[Execution contract](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/ports/AnalyticalExecutionPort.ts) · [Detail types](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/representation/SemanticDrillDown.ts) · [Detail validation](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/dataset/SemanticDetailTransition.ts) · [Network manager](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/network/NetworkManager.ts)

<a id="section-05"></a>

## 05. Which results can be trusted

Treat the WebSocket as a transport. It can deliver a well-formed answer to an obsolete question. Check the identity of both the investigation and the current selection before displaying the result.

### Session and request identity

Encode one MessagePack object per binary message using the existing library. Check size before decoding, validate the schema and reject unknown versions, extra fields or operations. The JSON in section 7 shows the logical object for readability.

| Scope | Validation rule |
|---|---|
| Session | The server authenticates the peer and allocates a random session ID. A fresh host epoch distinguishes server restarts. A new connection epoch invalidates the previous socket on resume. |
| Binding | Bind an opaque ID to the authorised file, fingerprint, version, worker generation, kernel version, model and decision. The host rebuilds the worker request from this record. Reject client-supplied paths, handles, executable code and raw dataset payloads. |
| Read | Use a unique request ID and a local selection counter. Match the reply to the pending request, target, offset, limit and current counter. Verify result identity, provenance and array lengths. Apply the complete view in one update. |
| Duplicate | Coalesce an identical in-flight read. Reject a reused ID with different parameters. Expire completed IDs with the binding. After reconnect, reissue only a still-relevant read with a fresh ID. |

### Proposed resource limits

Allow two reads in flight and one queued selection. Replace queued detail on a new selection. Start at 16 KiB per request and 1 MiB per reply. Reject oversized messages without truncating facts. Return a typed transport failure for invalid messages, timeouts or loss of residency. Preserve scientific refusals separately.

Allow 10 seconds for a warm read. A timeout cancels that ticket and leaves the committed view intact. Recycle an unresponsive worker under a new generation. Record queue time, kernel time, encoded bytes, discarded results and reconnect duration.

> **Required failure test**
>
> Select cell A, then B, then A again. Deliver the first A response last. Its target and dataset match, but the request ID and selection counter are obsolete. The headset must discard it without changing the view.

**Sources**

[Worker port](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/atlas/ports/WorkerAnalyticalPort.ts) · [Payload schema](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/moneta/representation/SemanticEmbodimentPayload.ts) · [Detail transition](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/app/dataset/SemanticDetailTransition.ts) · [MessagePack dependency](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/package.json)

<a id="section-06"></a>

## 06. Pair, disconnect and resume

Keep the connection disposable. The Mac retains a short-lived investigation session. A replacement connection must prove that it still belongs to that session before any result can update the headset.

### First use

**Wired development.** Enable Quest developer mode and authorise the Mac for USB debugging. Reuse the existing ADB reverse mapping for port 5173. Serve the app and compute route together on loopback. The mapping exists only while the development connection is available.

**Wireless use.** Put both devices on a trusted local network. Use a hostname that resolves to the Mac and a certificate the headset trusts. Serve HTTPS and WSS from that origin. Verify the WebSocket origin and session. Keep the Vite development service off the LAN.

The Mac displays a one-use pairing code. Expire it after 60 seconds or five failed attempts, require confirmation on the Mac and issue a revocable, read-only session. Keep the resume token in memory, rotate on use and exclude it from logs and URLs. Limit access to approved fields in the selected file.

### Proposed recovery policy

| Event | Response |
|---|---|
| Lost heartbeat | Ping every 5 seconds. After two missed replies, show Offline, stop new reads and retain the last complete view. Surface a socket close immediately. |
| Headset removed | Pause requests when the session is hidden. On return, check the connection and reacquire the XR session if it ended. A reload may require pairing again. |
| Link restored | Retry after 0.5 and 1 second, then every 1 to 2 seconds with jitter. Reauthenticate and send RESUME with the last accepted revision. Start a new connection epoch. |
| State diverged | Discard old replies. For a changed dataset, host restart or expired session, clear cached detail and require a fresh binding. Never replay a click against a new target. |
| End or revocation | Release worker handles and cached detail on explicit close. Retain disconnected sessions for at most 10 minutes. Apply the same expiry locally and clear on a reported revocation. |

> **Privacy boundary**
>
> Detail maps can contain every field of a row. Send IDs by default. Allow a separate exact read of approved fields only. Keep tracking local in assisted mode and exclude payloads, tokens and raw poses from ordinary logs.

**Sources**

[Quest launcher](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/scripts/quest-auto-trigger.mjs) · [Meta USB setup](https://developers.meta.com/vr/documentation/web/browser-remote-debugging/) · [WebXR origin](https://developers.meta.com/vr/documentation/web/port-vr-xr/) · [WebSocket heartbeat](https://github.com/websockets/ws) · [OWASP guidance](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html)

<a id="section-07"></a>

## 07. A test with a known answer

Use synthetic.binned-density-family v0.1.0 from nemosyne-data. Independent CSV checks confirmed 1,000 distinct IDs and equal occupancy at two coordinates. The three files match their catalogue hashes.

| Coordinate | Expected cell | Members | First page | Second page |
|---|---|---:|---:|---:|
| (-10, 0) | `density-cell:0-9` | 500 | 256 | 244 |
| (10, 0) | `density-cell:9-9` | 500 | 256 | 244 |

*Expected 10 by 10 output. The constant y axis maps to the final bin. Empty cells remain part of the lattice. The source has no variation in y.*

### Test the contract separately from representation choice

Pin a density request in a test harness. The product loader currently asks for 10 bins per axis. The schema permits up to 20. A real Moneta decision may abstain or choose another representation. Record that outcome without forcing a density view in the product.

```json
{"v":1,"type":"DETAIL","session":"s7","hostEpoch":4,"connectionEpoch":2,
 "binding":"b3","requestId":"r9","decisionId":"d5",
 "target":"density-cell:0-9","offset":0,"limit":256}
```

These IDs illustrate a bound session. The host maps `b3` to the full versioned identity. Expect 500 members and 256 distinct IDs. A second test request at offset 256 should return the remaining 244. Check the union against the local kernel for that same file.

Reverse the rows and add an irrelevant column in separate trials. Compare coordinate counts across files. Preserve each file’s identity and compare ordered IDs only within a file. Check that the extra field never crosses the link.

> **Negative test**
>
> Create a separate fixture with 1,001 members in one cell. Request just one ID. The Rust kernel must return RESOURCE_LIMIT because it checks total membership before paging. A smaller page cannot bypass that limit.

**Sources**

[Catalogue](https://github.com/TsatsuAmable/nemosyne-data/blob/c5682db2fd64dad1845018ca39cda47b2323de31/manifests/catalog.json) · [Original](https://github.com/TsatsuAmable/nemosyne-data/blob/c5682db2fd64dad1845018ca39cda47b2323de31/data/synthetic/binned-density-family/smoke.csv) · [Permuted](https://github.com/TsatsuAmable/nemosyne-data/blob/c5682db2fd64dad1845018ca39cda47b2323de31/data/metamorphic/binned-density-family/row-permuted.csv) · [Extra field](https://github.com/TsatsuAmable/nemosyne-data/blob/c5682db2fd64dad1845018ca39cda47b2323de31/data/metamorphic/binned-density-family/irrelevant-column.csv) · [Binning](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/wasm/src/moneta/density_embodiment.rs) · [Membership](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/wasm/src/moneta/drill_down.rs)

<a id="section-08"></a>

## 08. Use OXRSys unchanged first

Start with a native OpenXR cube on Apple Silicon. Verify that the Mac can drive the actual Quest client over USB. Only then substitute an Electron-rendered Three.js scene. This separates runtime failures from adapter failures.

```mermaid
flowchart TB
  subgraph M["Apple Silicon Mac"]
    E["Three.js in Electron"] -->|Stereo surface| A["Native OpenXR adapter"]
    A -->|Predicted views and actions| E
    A -->|Metal eye textures| O["OXRSys and VideoToolbox"]
    O -->|Timing and poses| A
  end
  O -->|Stereo video and pose metadata| Q["Native Quest client"]
  Q -->|Tracking and input| O
```

*The native adapter owns OpenXR timing and frame submission. The Electron window supplies images. OXRSys owns encoding and headset transport.*

### Integration boundaries

**Existing scene.** Keep the TypeScript scene, material and investigation logic. Introduce an XR frame source in Engine and input adapters in Controllers and Hands. The current code reads WebXR session objects directly. The native branch needs equivalent per-eye transforms, actions and joint validity.

**Mac bridge.** Load only the packaged Nemosyne renderer in a sandboxed Electron window. Keep Node integration disabled there. An Objective-C++ Node-API module in the main process owns an OpenXR thread, Metal resources and the process-local IOSurface handle. Expose a small, validated IPC interface.

**Headset.** Use the existing native client. Check the runtime’s documented Apple Silicon and macOS 14+ requirement, client version, codec and Metal extension XR_KHR_metal_enable on the actual M1.

**Network.** OXRSys keeps Wi-Fi discovery and failover active even in USB mode. Log the active route and exclude failovers from the USB baseline. Isolate the test network and use synthetic scenes until peer authentication and media confidentiality are verified.

> **Main uncertainty**
>
> Electron exposes shared textures, and OXRSys accepts Metal image copies. Neither fact guarantees that an asynchronous paint event will arrive in time or correspond to the intended head pose. Section 9 defines the test.

**Sources**

[Engine](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/vr/Engine.ts) · [Controllers](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/vr/Controllers.ts) · [Hands](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/src/vr/Hands.ts) · [Runtime](https://github.com/demonixis/oxrsys/blob/61bb451d0633ec3458fa0d18e835ab5c94386d3c/docs/architecture.md) · [Transport](https://github.com/demonixis/oxrsys/blob/61bb451d0633ec3458fa0d18e835ab5c94386d3c/docs/protocol.md) · [Offscreen rendering](https://www.electronjs.org/docs/latest/tutorial/offscreen-rendering/) · [Electron security](https://www.electronjs.org/docs/latest/tutorial/security)

<a id="section-09"></a>

## 09. Keep each image with its pose

An OpenXR frame has a target display time. Both eye images, their projection matrices and the input sample must refer to that same frame. An Electron paint callback alone cannot prove that relationship.

### One frame through the adapter

| Step | Responsibilities and failure behaviour |
|---|---|
| 1   Predict | On the native render thread, call xrWaitFrame and xrBeginFrame. Respect shouldRender. Locate both views for the predicted display time, synchronise actions and validate tracking in a shared reference space. |
| 2   Request | Issue a ticket containing a frame ID, target time, per-eye poses and fields of view, viewport sizes and reference-space revision. Render one side-by-side surface with independent off-axis cameras. Check metres, handedness and projection conventions. |
| 3   Identify | In the prototype, encode the ticket ID and eye label in diagnostic pixels in each half. Verify both against the request. Deliberately delay, duplicate and reorder frames. Accept no correlation based solely on callback order. |
| 4   Copy | Import the process-local IOSurface into Metal. Check dimensions, colour space, pixel format and orientation. Acquire and wait for swapchain images. Copy each eye to the correct image or array slice and order GPU work before release. |
| 5   Submit | Release swapchain images under the graphics binding rules. Submit the matching projection views with xrEndFrame. Release the Electron texture after the GPU finishes reading it. Never block the Electron event loop waiting for a pose. |
| 6   Recover | For a miss, end the begun frame without a new projection layer. Release acquired resources safely. Track drops and reinitialise on device loss. Never attach the most recent pose to an old image. |

### Bound the queue

Start with two texture slots and one pending render request. If both slots are busy, skip new work. During resize or recenter, retire old tickets and wait for outstanding GPU reads before destroying their resources. On loss of a controller, clear pressed actions immediately.

> **Stop condition**
>
> A diagnostic pixel check can expose errors but may add latency. Require a reliable low-overhead frame identity mechanism before product use. If the bridge cannot prove that match, stop the Electron path and retain assisted mode.

**Sources**

[Wait frame](https://registry.khronos.org/OpenXR/specs/1.1/man/html/xrWaitFrame.html) · [End frame](https://registry.khronos.org/OpenXR/specs/1.1/man/html/xrEndFrame.html) · [IOSurface](https://www.electronjs.org/docs/latest/api/structures/shared-texture-handle) · [Texture lifetime](https://www.electronjs.org/docs/latest/api/structures/offscreen-shared-texture) · [Metal import](https://developer.apple.com/documentation/metal/mtldevice/maketexture%28descriptor%3Aiosurface%3Aplane%3A%29) · [Pose metadata](https://github.com/demonixis/oxrsys/blob/61bb451d0633ec3458fa0d18e835ab5c94386d3c/docs/protocol.md)

<a id="section-10"></a>

## 10. When a fork would help

A browser receiver would let a Quest user open a URL to view a streamed application. This removes the native headset install. A Mac application must still produce a correctly timed stereo image.

```mermaid
flowchart TB
    R["Mac OpenXR application"] -->|Eye images| H["OXRSys"]
    H <-->|Native wire protocol| G["Mac protocol gateway"]
    G -->|WebRTC stereo video| B["Quest WebXR receiver"]
    B -->|Pose and input| G
    G <-->|Authenticated signalling| B
```

*A separate gateway is the first experiment. WebRTC carries video and tracking. HTTPS and WSS handle pairing and signalling. The gateway is outside the analytical service.*

### What the gateway has to prove

The existing OXRSys client protocol uses raw UDP over Wi-Fi or framed TCP over ADB. Ordinary web pages cannot open these sockets. A Mac gateway could act as a protocol client, advertise a compatible codec and translate tracking, field of view, controller actions and timing reports.

Begin with negotiated H.264 and a single stereo stream. Repackage compatible encoded frames when possible. Preserve frame IDs, timestamps and render poses through video decode. Test a mapping from each decoded frame to its metadata. If the browser cannot identify and correctly present the pair, end the experiment.

Use an unordered, loss-tolerant channel for poses and a reliable channel for control. Test reconnect, keyframe requests, time alignment, per-eye projection, stale frames and reprojection during rapid turns. CloudXR.js demonstrates the general pattern with NVIDIA’s own runtime.

**Quest presentation.** Send the WebXR poses and projection for each eye to the gateway. Draw the decoded left and right regions in their matching views. Drop a pair with missing pose metadata. Keep connection status and the exit control local.

> **Fork criterion**
>
> Change OXRSys only if a measured requirement, such as missing frame metadata at the gateway boundary, cannot be met externally. Reproduce it against a pinned release, propose a narrow upstream change and isolate any patch. A general Mac browser backend is a separate project.

**Distribution.** Keep project-owned OXRSys modifications under MPL 2.0, retain notices and offer the covered source to binary recipients. Review third-party components separately. Keep Nemosyne’s adapter in its own files.

**Sources**

[Wire protocol](https://github.com/demonixis/oxrsys/blob/61bb451d0633ec3458fa0d18e835ab5c94386d3c/docs/protocol.md) · [Browser sockets](https://developer.chrome.com/docs/iwa/direct-sockets) · [CloudXR.js](https://docs.nvidia.com/cloudxr-sdk/release/6/usr_guide/cloudxr_js/index.html) · [Licensing](https://github.com/demonixis/oxrsys/blob/61bb451d0633ec3458fa0d18e835ab5c94386d3c/docs/licensing.md) · [MPL 2.0](https://www.mozilla.org/en-US/MPL/2.0/) · [Mozilla FAQ](https://www.mozilla.org/en-US/MPL/2.0/FAQ/)

<a id="section-11"></a>

## 11. Measure the work that moved

Compare the same analytical question and the same visible scene across modes. Report a smaller scene as a separate intervention. A faster summary of 100 cells cannot establish a speedup for rendering 100,000 individual observations.

### Controlled comparison

Record the build, dataset hash, decision and model, Mac power state, Quest OS, browser, client, refresh rate, codec, resolution and network path. Use the same script with at least 30 warm reads per run. Start with five paired five-minute runs per condition, alternate order and separate cold loads from warm reads.

| Experiment | Proposed acceptance criteria for advancing the pilot |
|---|---|
| Correctness | Compare local and remote dataset identities, cell counts, detail membership, order within the same file, provenance, limitations and refusals. Require exact agreement on deterministic outputs and zero stale commits. |
| Assisted benefit | At 100,000 rows, target at least 20% lower median of per-run p95 query-to-submit times, or complete a predeclared workload the local path cannot fit. Require no loss of task fidelity. Repeat with one million rows only after the smaller case passes. |
| Headset pacing | At 90 Hz the interval is 11.11 ms. Report app CPU, GPU where available, missed intervals and compositor reprojection separately. Aim for under 1% missed intervals and no increase over local above 0.5 percentage points. |
| Recovery | Interrupt the link for 10 seconds, hide and resume the headset, restart the worker, switch the data and revoke access. Require zero wrong bindings and recovery within 5 seconds of a usable link for at least 19 of 20 valid resume trials. |
| Streamed viability | Use a native cube as the control. Require zero swapped eyes, incorrect pose matches or stuck actions. Target at most one extra refresh interval of p95 end-to-end delay from the adapter at the same settings. Check label readability and exact picking. |

On the Quest clock, measure from selection to the first frame submitted with its result. Use a high-speed camera or equivalent instrument for actual display and motion-to-photon timing. Without it, label software timings as proxies. Never subtract unsynchronised Mac and Quest clocks.

> **Evidence standard**
>
> These are proposed engineering thresholds. Retain traces and per-run results, including failures. Repeat promising cases for 30 minutes to check thermal and memory drift. Comfort and comprehension require physical user testing.

**Sources**

[Quest measurements](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/work/quest-compute/QCA0_BASELINE.md) · [Product roadmap](https://github.com/TsatsuAmable/nemosyne/blob/547be990009dbc69e231991999add803546e11ca/docs/ROADMAP.md) · [Qualification matrix](https://github.com/demonixis/oxrsys/blob/61bb451d0633ec3458fa0d18e835ab5c94386d3c/docs/support-matrix.md)

<a id="section-12"></a>

## 12. What to build first

The first deliverable is a repeatable comparison of one direct query and the same query over loopback. It can run on a development machine before the Quest is available. No OXRSys work is on its critical path.

| Step | Change | Evidence to retain |
|---|---|---|
| A1   Host | Package the Node worker. Bind the smoke CSV from the Mac, run the density query locally and return its typed result to a loopback test client. | Pin the kernel, dataset and plan. Compare complete results and refusals with the reference worker. |
| A2   Quest | Add the remote descriptor and port behind an opt-in setting. Render density, select one cell, inspect a member and return to the same selection. | Run a browser journey with a simulated XR device. Assert zero dataset uploads, no full row copy and no frame-loop dependency on a reply. |
| A3   Recovery | Add pairing, limits, cancellation, rebinding and visible offline state. Test a delayed reply after switching files. | Retain a failure matrix with no stale commits, unauthorised data or duplicate side effects. Verify the ordinary offline launch still works. |
| A4   Device | Rerun the physical Quest baseline on the same build. Compare local, USB-assisted and wireless-assisted operation. | Apply section 11. If no benefit survives transfer cost, keep standalone as the default and stop expansion. |
| S1   Native | If rendering remains limiting, test an unchanged OXRSys build with a native cube, then the Electron cube, then a small Nemosyne scene. | Collect per-stage delays, frame identity checks, input traces and headset observations. Stop at the first failed comparison. |
| S2   Browser | Only if native installation is a material obstacle, compare a WebRTC gateway with the working native client. | Record decode and pose alignment, added latency and deployment effort. Decide on a fork using section 10. |

### Release and rollback

Choose an explicit mode when opening a session. Keep standalone available offline. Disable remote execution by closing the binding and clearing its cache. Return to a local dataset only through an explicit reopen. Never promote remote evidence into an archive without verified replay.

> **Review checkpoints**
>
> The [roadmap](../ROADMAP.md#next-work-and-ownership) governs sequencing. Resolve [RFC 0017](../rfcs/0017-mac-assisted-analysis.md) before product integration. The source links pin the reviewed versions. Recheck interfaces against current main when picking up A1.

**Sources**

[TsatsuAmable/nemosyne @ 547be990](https://github.com/TsatsuAmable/nemosyne/tree/547be990009dbc69e231991999add803546e11ca) · [demonixis/oxrsys @ 61bb451d](https://github.com/demonixis/oxrsys/tree/61bb451d0633ec3458fa0d18e835ab5c94386d3c) · [TsatsuAmable/nemosyne-data @ c5682db2](https://github.com/TsatsuAmable/nemosyne-data/tree/c5682db2fd64dad1845018ca39cda47b2323de31)
