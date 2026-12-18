---
name: form-change
description: Implement a form or page change from a description, ticket, or designs using existing repository patterns.
disable-model-invocation: true
---

# Form change

Help the developer implement a form or page change using the description,
ticket, designs, screenshots or other material provided. If no change has
been described, ask for a brief description and any available ticket or design.

## Understand the change

1. Read the supplied material and the affected repository's applicable
   instructions, documentation and test commands. Check its branch and
   working-tree status and preserve existing changes. If material cannot be
   accessed, say so and ask for the relevant content rather than guessing.
2. Trace the affected journey and inspect comparable pages before changing
   code. As relevant, inspect routes, controllers, templates, validation,
   services, API contracts, navigation and tests, including add and edit flows.
3. Identify missing or conflicting details that would affect behaviour or
   scope, including fields, conditional display, errors, existing values,
   saving, navigation and API support. Do not infer validation, navigation or
   persistence from screenshots or invent business rules.
4. Group consequential missing questions together and wait for answers before
   deciding those gaps. Remember answers; if a necessary detail remains
   unavailable, pause the affected work and explain what is needed instead of
   repeatedly asking. Proceed with independent work only where safe.
5. Briefly summarise the intended change and reasonable assumptions. If the
   requirements are clear, proceed without an extra confirmation.

## Implement

- Follow the current repository's patterns and comparable flows, including
  naming, structure, components, validation and test conventions. Reuse
  existing helpers where appropriate; avoid unrelated refactoring, abstractions
  and dependencies.
- Consider accessibility, including labels, hints, keyboard use and error
  summaries. Retain entered input on validation errors and handle failures
  explicitly, following existing patterns.
- Keep affected routes, data mapping, API contracts and add/edit flows
  consistent. Follow comparable flows for submitted and saved values, redirects,
  messages and API failures. Explain missing capabilities or other blockers
  rather than silently changing the requirements.
- For each new page, create or reuse the view template at the path resolved by
  the page's actual section, task and page identifiers. Wire it to the page's
  fields, validation errors and saved values, following comparable pages.
- Add or update focused tests covering acceptance criteria, meaningful
  behavioural risks introduced by the change, and distinct validation branches,
  error messages or boundary behaviours.
  - Cover the main happy path and distinct changed behaviours without
    duplicating existing coverage.
  - Parameterize closely related cases that share setup and assertions, such as
    several invalid date inputs. Keep cases separate where that improves
    readability or makes failures easier to diagnose.
  - Test behaviour at the appropriate level rather than implementation details.
    Do not add tests solely for framework behaviour, unchanged UI options,
    unchanged navigation or covered helpers. Mocked calls alone may not prove
    the user-visible result.
  - Preserve existing tests unless they directly contradict the new requirements.
    Remove or consolidate duplicate tests only when the duplication was caused
    by this change, not merely to reduce test count.
  - Follow the repository's existing test conventions and fixtures. Use existing
    journey or integration coverage where it already verifies the behaviour;
    add tests at the appropriate level for any remaining risks.
- Update directly affected documentation when needed.

## Validate and report

Run the smallest relevant tests and checks, including typecheck and lint where
applicable, using the repository's documented commands. For each new page,
verify that its actual resolved view renders the question and inputs, including
validation errors and retained values where applicable. Use an existing
integration test if it covers this; otherwise add a focused render test. Page
class tests or a mocked render call alone do not verify that the template exists
or renders. If rendering cannot be checked, report it as unverified.

Check the affected journey from its relevant entry point where practical, and
review the final diff for unintended changes. For visual changes, compare
relevant screen states and responsive layouts where practical. Report any
checks or visual review that could not be performed as unverified.

Report what was implemented, what was blocked, and what was not verified. State
the checks run and their results, assumptions, and any visual or accessibility
review still needed. Do not claim a check was completed unless it was actually
performed.
