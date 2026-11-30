# Supabase root CA

Public certificate, not a credential. Downloaded from the official Dashboard source URL:
https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt

The URL is defined by Supabase Studio hooks/custom-content/custom-content.json.
SHA256 fingerprint: 807025AD50D4ED219D2C9C7D299C004F824EB00CF7F65AFEF607D07B72E6CAFA.

For Node use NODE_EXTRA_CA_CERTS=server/certs/supabase-prod-ca-2021.crt at process startup. Keep sslmode=verify-full and DATABASE_SSL=true. Do not use rejectUnauthorized=false or NODE_TLS_REJECT_UNAUTHORIZED=0. This verifies the client-to-pooler connection. PostgreSQL pg_stat_ssl reports the separate pooler-to-database leg, not the client socket.
