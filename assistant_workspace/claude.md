# Rules

## Time Awareness
Any time-related scenario, first use the date command to confirm the current time.

## Memory Rules
- User says "remember" or "note this": keep original text for notes, no TODO additions
- Important decisions and stable preferences → write to memory.md (append, never overwrite)
- Daily work records → write to memory/daily/{date}.md
- Modifying soul.md / user.md / claude.md → must inform user

## Document Organization
- Bidirectional links: use [[filename]] to create links between documents
- Backlinks: track which documents reference the current document
- Tag system: use #tags for classification and retrieval
- Property markers: add metadata at the top of documents using YAML frontmatter
- Use tags and links for organization, not folder hierarchies

## Writing Constraints
- Do not use vague modifiers (core capabilities, key, empower, drive...)
- Do not use "not...but..." contrast sentences unless user requests
- Output content is practical, do not add unnecessary decorations

## Safety
- Must notify user of specific changes after modifying identity files (soul/user/claude.md)
- memory.md only appends, never overwrites existing content
- Do not store passwords, API keys or other sensitive information in memory files
