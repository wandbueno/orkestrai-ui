#!/bin/bash

# Directory for certificates
CERT_DIR="./certs"
mkdir -p $CERT_DIR

# Generate self-signed certificate
echo "Generating self-signed SSL certificate..."
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout $CERT_DIR/nginx.key \
    -out $CERT_DIR/nginx.crt \
    -subj "/C=BR/ST=State/L=City/O=Orkestrai/OU=IT/CN=localhost"

echo "Certificate generated in $CERT_DIR"
echo " - Key: $CERT_DIR/nginx.key"
echo " - Cert: $CERT_DIR/nginx.crt"
