---
title: The Art of Naming Things
description: Skip the fluff — embed meaning into names, use named properties, and prefix your helpers.
tag:
  - mix
  - naming
  - clean-code
---

# The Art of Naming Things

Naming things is the hardest part of a project.

Both you, your team, and AI sla... I mean *agents* will interact with those names every single day. It's a delicate balance between creativity, clarity, and meaning.

But let's skip the bullshit.

## Embed the Meaning Into the Name

A method that actually works is embedding what a thing *does* (and returns) directly into its name.

Say you have a function that calls an API to get a user's name:

```javascript
function get_user(user_id) {
  const user = api.get_user(user_id);
  return user.name;
}

// somewhere else
function foo() {
  const mail = get_user(1).mail;
}
```

> I pray for you to be using TypeScript — because if not, well, they say real men test in prod, right?

That bug comes straight from the misleading name `get_user`. It calls an API and only returns a name, so call it `fetch_user_name`:

```typescript
function fetch_user_name({ user_id }: { user_id: number }) {
  const user = api.get_user(user_id);
  return user.name;
}
```

Named properties are also much easier to reason about than an opaque list of positional arguments.

## Helper Functions

> A helper function is a function that helps another function do its job.

In software engineering, helpers reduce redundancy and improve readability. In dense codebases (like Minecraft modding), though, it becomes a nightmare telling helpers apart from standalone functions.

The fix is, yet again, name embedding:

```javascript
function helper_parse_level_1_data() {
  // ...
}
```

Or simpler:

```javascript
function _parse_level_1_data() {
  // ...
}
```

## Class Names

Honestly, I don't have much to say about class naming. Keep it short and use `PascalCase`.

## Summary

1. Embed the meaning of a thing into its name.
2. Prefer named properties over opaque positional arguments.
3. Use a `_` prefix for helper functions.

That's it.

> If you're naming a function that performs actions, use a **verb**.  
> If you're naming a function that returns a value, use a **noun**.
