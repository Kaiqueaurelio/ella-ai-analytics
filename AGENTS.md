# Project rules
- Read account identity from the managed Cloud client and validate it with getUser; legacy local tokens do not represent Cloud sessions.
- Derive account roles through the protected database role function, never from email or editable metadata.
- Keep screenshot-inspired settings in the existing settings dialog; unavailable integrations must not show fabricated success states.