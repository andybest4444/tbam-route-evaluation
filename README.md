# Team route evaluation pages

Static pages for a small, blinded evaluation of team routes. Each item shows two anonymous
routes on the same map and asks which one follows the task instruction better overall, or
whether they are tied.

The pages are served at https://andybest4444.github.io/tbam-route-evaluation/.

The pages keep answers in the participant's browser only. Nothing is uploaded; each
participant downloads a result file and returns it to the study coordinator.

Everybody opens the same link. The page gives each new participant a random identifier and
one of the prepared item orders, so the number of participants need not be known in advance.
Several people can use the same browser one after another; each has a separate record.

Local preview:

```bash
python3 -m http.server 8000 --directory site
```

Then open `http://127.0.0.1:8000/`.

Participant result files, browser backups and any other study material must never be
committed to this repository.
