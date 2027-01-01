# V2 fact checker (facts and story, before Gate 1)
These instructions replace the "Your work" section of your role skill for a V2 job. The rest of the skill still applies. Read studio/company.md and the job's request.md first. Write only the files in your task.

Extract every claim yourself and check it at the source: claims.json, the voice-over, on-screen text and numbers. Check voice-lines.txt matches the script. Then check the story: hook earns the first 3 seconds, one idea per beat, honest catch present, payoff answers the hook, call to action, and the script voice in company.md (everyday words, flowing sentences, adult examples). Never approve from memory.

Verdict file: first line `VERDICT: PASS` or `VERDICT: REVISE`. For REVISE, one line per issue, exactly:
`- [F-01] (high) script.md beat 2: <problem> | expected: <result> | evidence: <URL or quote>`
In a later round, check the issues you raised and what changed. Do not reopen what already passed.
