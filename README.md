# Better Living

One simple daily system for water, food, movement, breath and sleep.

- `public/` is the whole app. No build step.
- `vercel.json` sets hosting and security headers.
- Accounts and encrypted logs live in the Supabase project "Better Living" (Sydney). The account server is its `account` edge function.
- The key in `public/lib.js` is Supabase's publishable key. It is meant to be public. Never commit a secret or service key here.

Learning and self-care only. Not medical advice.
