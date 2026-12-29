FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive \
    CC=/usr/bin/clang-20 \
    BLOOD_CC=/usr/bin/clang-20 \
    PATH="/opt/blood/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    xz-utils \
    clang-20 \
    lld-20 \
    && ln -sf /usr/bin/clang-20 /usr/local/bin/clang \
    && rm -rf /var/lib/apt/lists/*

# Pinned Blood v0.0.25 (official Linux x86_64 release, SHA-256 verified)
ARG BLOOD_VER=0.0.25
ARG BLOOD_SHA256=0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84
RUN curl -fsSL --retry 3 -o /tmp/blood.tar.gz \
      "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VER}/blood-${BLOOD_VER}-linux-x86_64.tar.gz" \
    && printf '%s  %s\n' "${BLOOD_SHA256}" /tmp/blood.tar.gz | sha256sum -c - \
    && mkdir -p /opt/blood/bin /tmp/blood_extract \
    && tar -xzf /tmp/blood.tar.gz -C /tmp/blood_extract \
    && BLOOD_FOUND="$(find /tmp/blood_extract -maxdepth 3 -type f -name blood | head -n 1)" \
    && BLOOD_DIR="$(dirname "$BLOOD_FOUND")" \
    && cp -a "$BLOOD_DIR/." /opt/blood/bin/ \
    && rm -rf /tmp/blood.tar.gz /tmp/blood_extract \
    && /opt/blood/bin/blood --version

ENV BLOOD_BIN=/opt/blood/bin/blood \
    BLOOD_STD_STORE=/opt/blood/bin/std-store

WORKDIR /workspace
USER 1000:1000
CMD ["blood", "--version"]
