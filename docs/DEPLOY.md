# Hosting ammarmontaser.com on Google Cloud

The site runs as a container on **Cloud Run** in `europe-west1`. It switches off when nobody is visiting.

| What | Where |
|---|---|
| Google Cloud project | `ammar-portfolio-site` ("Ammar's Portfolio") |
| Billing account | the one with the Google startup credits |
| Container images | Artifact Registry, repository `web` (the 3 newest are kept) |
| Account the site runs as | `portfolio-run`, which has no permissions |
| Account GitHub deploys with | `portfolio-deploy`, which can only store images and update this one service |
| Account for building by hand | `portfolio-build`, which can only read the upload, store images and write logs |

The site has no passwords or secret keys, so there is nothing to configure.

## Deploy

**Push to `master` or `founder-redesign`.** GitHub builds the site, tries it, and puts it live in a few minutes
(`.github/workflows/deploy.yml`). If anything fails, the live site stays as it was. Follow it in the repo's **Actions** tab,
where **Run workflow** also deploys again without a push.

No key is stored in GitHub. Google trusts this repo by its ID, and only for those two branches
(workload identity pool `github`, provider `portfolio`). To deploy from another branch, add it both there and in the workflow.

### By hand, without GitHub

Run this from the repo folder. It builds what is on your disk, committed or not.

```bash
P=ammar-portfolio-site
TAG=$(date +%Y%m%d-%H%M%S)

gcloud builds submit . --project=$P --region=europe-west1 \
  --config=cloudbuild.yaml --substitutions=_TAG=$TAG \
  --service-account=projects/$P/serviceAccounts/portfolio-build@$P.iam.gserviceaccount.com \
  --gcs-source-staging-dir=gs://${P}_cloudbuild/source \
&& gcloud run deploy portfolio --project=$P --region=europe-west1 \
  --image=europe-west1-docker.pkg.dev/$P/web/portfolio:$TAG \
  --service-account=portfolio-run@$P.iam.gserviceaccount.com \
  --allow-unauthenticated --port=8080 --cpu=1 --memory=512Mi \
  --min-instances=0 --max-instances=3 --concurrency=80 --cpu-throttling --cpu-boost
```

It ends by printing a `…run.app` address. Check the site there before touching the domain.

## Connect the domain (once, after the site works on its run.app address)

1. Prove you own the domain: `gcloud domains verify ammarmontaser.com`.
   A Google page opens. Choose DNS and add the TXT record it shows in Cloudflare.
2. Create the two mappings. Each command prints the DNS records it needs:
   ```bash
   for d in ammarmontaser.com www.ammarmontaser.com; do
     gcloud beta run domain-mappings create --service=portfolio --domain=$d \
       --project=ammar-portfolio-site --region=europe-west1
   done
   ```
3. In Cloudflare → DNS, write down the current records for `ammarmontaser.com` and `www` (they point at Vercel),
   then replace them with the printed ones. **Leave the MX and other TXT records alone**: they run your email.
4. Set the new records to **DNS only (grey cloud)** and leave them that way. Google issues and renews the HTTPS
   certificate itself, and Cloudflare's proxy can get in the way. The first certificate usually takes 15–60 minutes.
5. Check that `https://ammarmontaser.com` opens and that `https://www.ammarmontaser.com` forwards to it.
   Only then remove the site from Vercel.

## Undo a bad deploy

```bash
gcloud run revisions list --service=portfolio --project=ammar-portfolio-site --region=europe-west1
gcloud run services update-traffic portfolio --to-revisions=<older-revision>=100 \
  --project=ammar-portfolio-site --region=europe-west1
```

After a rollback, new deploys do not receive visitors until you run the second command with `--to-latest`
in place of `--to-revisions=…`. Only the 3 newest images are kept, so go back at most two versions.

## Cost

Expect about $0–2 a month at personal-site traffic, charged to the billing account above.
Hosting and builds should mostly fit in Google's free allowance, which is shared with Hype's projects on the same billing account.
The main cost is data sent to visitors, roughly $0.12 per GB. `--max-instances=3` limits how far a traffic spike can go.
Because the site sleeps when idle, the first visitor after a quiet spell waits a second or two.
