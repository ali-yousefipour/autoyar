# Product

<!-- impeccable:product-schema 1 -->

## Platform

Windows desktop application and Chrome browser extension

## Users

Primary users are Persian-speaking operators who prepare, review, and run browser workflows during daily work. System administrators are a secondary audience who install the extension and Windows companion, connect Chrome to the local workflow library, and troubleshoot setup.

## Product Purpose

AutoYar is a Windows desktop application paired with a Chrome extension for recording, reviewing, and replaying browser workflows. The operator records a permitted process in Studio, reviews the captured steps, supplies temporary inputs, confirms required permissions and tabs, replays the workflow, and inspects its execution status. The desktop application guides extension installation and Chrome connection setup. Success means the operator can repeat a reviewed process deliberately and recognize when a result needs manual review.

## Positioning

AutoYar combines a recorder, visual workflow editor, and replay controls in a Chrome extension with a Windows desktop setup and connection guide. Workflows use a versioned declarative schema and explicit browser permissions; the current product does not claim production completion or automatic recovery.

## Operating Context

Operators use the Studio side panel alongside browser pages. Their primary path is to select authorized tabs, record interactions without storing typed values, review the captured definition, supply temporary inputs when replaying, grant optional site access, and observe progress or an uncertain result. Administrators use the Windows desktop application for unpacked-extension setup and optional Native Messaging registration. The two audiences share one product, with the operator's recording and replay path taking priority.

## Capabilities and Constraints

- Studio supports version 2 workflow recording, visual editing, JSON editing, validation, temporary runtime inputs, simple single-column CSV import, optional origin permission requests, background execution, stop, and metadata-only run history.
- The extension retains a compatibility panel for version 1 workflows. Desktop library access is available through the Native Messaging host when configured.
- The Windows application guides unpacked-extension installation, reports local component state, opens Chrome setup or Studio when the Native Messaging host is registered, and can register or remove that host for the current user. Recording and replay remain in the extension Studio.
- A workflow and page content are untrusted. Execution stays within the declared schema; arbitrary code, remote code, and unrestricted file access are out of scope.
- Ambiguous outcomes require manual inspection and must not trigger an automatic retry. Inputs and workflow state are not durably recoverable after a Chrome or Service Worker restart.
- Real service origins, selectors, accounts, and operational data are not approved for fixtures or testing. Verification uses synthetic local pages only.
- Persistent multi-job queue, automatic resume, scheduling, XLSX, native Windows workflow designer, signed releases, and verified production integrations are not implemented.

## Brand Commitments

The product name is AutoYar (اتوماسیون‌یار). Studio and user-facing instructions are Persian and right-to-left. The approved visual direction is Persian editorial page composition: precise type hierarchy, clear working sections, warm paper surfaces, and restrained margin notes. Status uses direct labels and tabular details. Vazirmatn 33.003 is bundled locally under SIL OFL 1.1 so typography is consistent and works offline.

## Evidence on Hand

The repository includes synthetic browser fixtures and automated unit and Playwright Chromium flows. These demonstrate code behavior on local test pages, not success on a production service or installed Chrome. There are no approved production screenshots, customer claims, or real-world workflow outcome metrics.

## Product Principles

- Make the operator's next safe action clear.
- Show actual connection and execution state with a recovery path.
- Ask for site access only when the user chooses to run a workflow.
- Keep uncertain outcomes visible and require human review before restarting.
- Label incomplete, synthetic, and unverified capabilities honestly.
