# Set up the Gita Abhyasa media domain

`media.gita-abhyasa.info` serves files from the `slokastorage` Azure Blob Storage account over HTTPS. The landing page continues to use `www.gita-abhyasa.info`.

Request path:

```text
media.gita-abhyasa.info
  → Cloudflare DNS (DNS-only CNAME)
  → Azure Front Door endpoint and route
  → slokastorage.blob.core.windows.net
```

## 1. Keep the registration in Squarespace

The domain was registered through Google Domains and migrated to Squarespace. Squarespace handles registration and renewal. The domain already uses Cloudflare’s nameservers, so DNS edits go in Cloudflare. We kept the existing nameservers and the DNS records for the landing page in place.

The TXT record initially entered in Squarespace had no effect on public DNS because Cloudflare was authoritative.

## 2. Create the Front Door profile in Azure

1. In **Subscriptions → Pay-As-You-Go → Resource providers**, register `Microsoft.Cdn`. This resolved the provider registration error in the Front Door creation form.
2. In **Front Door and CDN profiles**, create a **Standard** profile named `gita-app-frontdoor-profile` in the existing `gita-app-rg` resource group. The endpoint name is `gita-abhyasa-media`.
3. Use **Storage (Azure Blobs)** as the origin type. In `default-origin-group`, confirm the origin is enabled and that both **Host name** and **Origin host header** are `slokastorage.blob.core.windows.net`. Keep certificate subject name validation enabled and use HTTPS port 443.
4. In **Settings → Domains → Add**, select **Non-Azure validated domain** and **All other DNS services**. Enter `media.gita-abhyasa.info` and select an **Azure-managed certificate**.
5. Once the domain’s validation state is **Pending**, click it and copy the TXT value Azure generated.

[Azure provider registration](https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/resource-providers-and-types) · [Azure Front Door custom domains](https://learn.microsoft.com/azure/frontdoor/standard-premium/how-to-add-custom-domain)

## 3. Validate the domain in Cloudflare and associate the route

1. In **Cloudflare → gita-abhyasa.info → DNS → Records**, add a **TXT** record named `_dnsauth.media`. Paste the exact Azure-generated value into **Content**. Cloudflare appends `gita-abhyasa.info` to the name.
2. When Azure shows **Approved**, associate the domain with the `gita-abhyasa-media` endpoint and its `default-route`. Confirm that the route is enabled and uses `default-origin-group`. A match pattern of `/*` covers all container paths. Keep **Origin path** blank to preserve the full blob path, and use **HTTPS only** to forward requests to storage.
3. In Cloudflare, add the following record:

   | Field | Value |
   | --- | --- |
   | Type | CNAME |
   | Name | `media` |
   | Target | `gita-abhyasa-media-eeb7heeyguh0gtb6.z02.azurefd.net` |
   | Proxy status | DNS only (gray cloud) |
   | TTL | Auto |

4. In Azure, confirm the domain is associated and the certificate state shows **Deployed**.

[Cloudflare DNS record management](https://developers.cloudflare.com/dns/manage-dns-records/how-to/create-dns-records/) · [Azure Front Door routes](https://learn.microsoft.com/azure/frontdoor/manager)

## 4. Verify DNS and HTTPS

Run these checks. The second command requests headers only.

```bash
nslookup media.gita-abhyasa.info
/usr/bin/curl -q -I 'https://media.gita-abhyasa.info/gita-app-resources/common/audio/chapter-04/21.mp3'
```

The DNS lookup followed the CNAME to the Front Door endpoint. During setup, DNS resolved before Front Door started serving the custom-domain certificate. The final HTTPS check passed certificate validation and returned **HTTP 200**, `Content-Type: audio/mpeg`, and `Accept-Ranges: bytes`.

The consolidated app uses the vanity hostname for Sloka Storage URLs in its API and bundled Vishnu Sahasranamam and Narayaneeyam pages. Deploy the frontend and API together to roll out the update.
