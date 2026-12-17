# Commenting on spec documents

Comment threads live on designs and requirement documents, the way people leave them in the Envole editor. Each thread is anchored to one **section** of the document: either the whole section, or one exact passage in it. Other records, such as work items and tests, can't take comments.

## Whose name a comment carries

A comment you post appears **under the user's name**, flagged as written by an agent, and teammates see it in the editor straight away. So every comment and reply is a draft until the user approves it:
1. draft it;
2. show it to the user with the section it anchors to, or the thread it answers;
3. post only what the user approves, all of it or the ones they pick, with the wording they settle on.

Batch your drafts and show them together, rather than asking about each comment on its own.

## Reading threads

- `list_spec_document_comments` returns a document's open threads. Each thread has its `threadId`, `anchorSectionId`, `isResolved` and its comments, with `authorName`, `isAgentAuthored`, `isEdited` and `createdAt`. Pass `includeResolved: true` to see settled threads too, for example to check whether a question was already answered.
- To see what a thread is about, match its `anchorSectionId` with the `sections` returned by `get_spec_document_content`. Each section's `label` locates its text in the `markdown`.
- Read the whole thread before you act on it: later comments often narrow or overturn the first one.

## Writing a comment

- **Anchor it narrowly.** `add_spec_document_comment` takes a `sectionId` from `get_spec_document_content` or `list_spec_document_sections`. To highlight one passage, pass `quote`: text copied exactly from that section, case and spacing included, that occurs in it only once. Omit `quote` to comment on the whole section, which is the only option for a section whose `hasText` is false.
- **Answer in the thread.** When a thread already covers your point, use `reply_to_spec_document_comment` instead of starting a new one.
- **One point per comment.** State the point, what it affects, and what you propose. Name the work items it touches as `WI-<number>`, and requirements by display ID, for example `AUTH-3`.
- **Plain text.** Separate paragraphs with a blank line. Mentions and formatting don't render. The limit is 10,000 characters.

## Changing threads

| Change | Tool | Rule |
|--------|------|------|
| Resolve a thread | `resolve_spec_document_comment_thread` | A thread a person started: only when the user confirms it is addressed. A thread you started: once it is settled. |
| Reopen a thread | `reopen_spec_document_comment_thread` | When the user asks, or when a resolved point turns out to be unsettled. Say why in a reply. |
| Edit a comment | `edit_spec_document_comment` | Only comments an agent wrote for this user; the tool rejects anyone else's. |
| Delete a comment | `delete_spec_document_comment` | Only when the user asks. Confirm first, quoting the comment. Deleting a thread's last comment deletes the thread. |

## A comment doesn't change the document

No MCP tool writes a document's body. When a comment calls for a change to the text, draft the new text of that section, as markdown, for the user to paste in the Envole editor. Before resolving the thread, confirm the change landed: `get_spec_document_content` returns a new `checksum` after an edit, and the section reads as agreed.
