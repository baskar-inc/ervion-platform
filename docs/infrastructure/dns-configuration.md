# DNS Configuration Guide

## Domain: `ervion.tech`

### Option A: Vercel Nameservers (Recommended)

**Best for:** Full Vercel integration, automatic SSL, edge network

**Steps:**

1. **In Vercel Dashboard:**
   - Go to **Projects** → Select `ervion-platform` → **Settings** → **Domains**
   - Click **Add** → Enter `ervion.tech`
   - Vercel will provide nameservers (e.g., `ns1.vercel-dns.com`, `ns2.vercel-dns.com`)

2. **At Domain Registrar (GoDaddy, Namecheap, Cloudflare, etc.):**
   - Log in to your registrar
   - Find **Nameservers** or **DNS Management**
   - Replace existing nameservers with Vercel's nameservers
   - Save changes

3. **Verification:**
   - Wait for DNS propagation (5 minutes to 48 hours)
   - In Vercel Domains page, status will change to **Valid Configuration**
   - SSL certificate auto-provisioned

---

### Option B: CNAME Records (Keep Current Registrar)

**Best for:** Keeping existing DNS provider, email hosting, subdomain flexibility

**Required Records:**

| Type | Name | Value | TTL |
|------|------|-------|-----|
| CNAME | @ | `cname.vercel-dns.com` | 3600 (1 hour) |
| CNAME | www | `cname.vercel-dns.com` | 3600 (1 hour) |

**Steps:**

1. **In Vercel Dashboard:**
   - Go to **Projects** → `ervion-platform` → **Settings** → **Domains**
   - Click **Add** → Enter `ervion.tech`
   - Select **"Add CNAME records"** option
   - Vercel will verify the records

2. **At Domain Registrar:**
   - Go to **DNS Management** / **Zone Editor**
   - Add/Update the two CNAME records above
   - Remove any existing A records for `@` and `www`
   - Save changes

3. **Verification:**
   - Wait for DNS propagation
   - In Vercel Domains page, status will show **Valid Configuration**
   - SSL certificate auto-provisioned

---

### Option C: A Record + CNAME (If CNAME at apex not supported)

**Best for:** Registrars that don't support CNAME at root (@)

| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | @ | `76.76.21.21` (Vercel Anycast IP) | 3600 |
| CNAME | www | `cname.vercel-dns.com` | 3600 |

---

## DNS Propagation Check

```bash
# Check A record
dig ervion.tech A

# Check CNAME
dig www.ervion.tech CNAME

# Check Vercel nameservers
dig ervion.tech NS

# Online tools:
# - https://dnschecker.org
# - https://www.whatsmydns.net
```

---

## Post-DNS Steps

1. **Update Environment Variables:**
   - In Vercel: Project → Settings → Environment Variables
   - Update `NEXT_PUBLIC_SITE_URL` to `https://ervion.tech`

2. **Update Supabase Auth Settings:**
   - Supabase Dashboard → Authentication → URL Configuration
   - Site URL: `https://ervion.tech`
   - Redirect URLs: `https://ervion.tech/api/auth/callback`

3. **Update GitHub Actions:**
   - No changes needed (workflows use `https://ervion.tech`)

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Domain shows "Invalid Configuration" | Wait 48h, verify records with `dig`, check for conflicting records |
| SSL not provisioning | Ensure CAA records allow Let's Encrypt / Vercel CA |
| `www` works but apex doesn't | Check A record or CNAME at `@` |
| Email stops working | Add MX records for your email provider alongside Vercel records |

---

## Cost Implications

- **Vercel Nameservers:** Free on all plans
- **Custom Domain:** Free on all Vercel plans
- **SSL Certificate:** Free (Let's Encrypt via Vercel)
- **DNS Queries:** Included in Vercel bandwidth

No additional cost for DNS configuration.