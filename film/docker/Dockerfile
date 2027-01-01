# Blood with the graphics chip beside it: films without a browser
FROM bloodrig-toolchain:0.0.25
USER root
RUN apt-get update && apt-get install -y --no-install-recommends libegl-dev libgles-dev libva-dev libegl1 libgles2 libegl-mesa0 libgl1-mesa-dri libgbm1 intel-media-va-driver fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
# only to look at what came out, never to make it
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
USER 1000:1000
