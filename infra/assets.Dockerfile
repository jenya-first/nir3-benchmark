FROM nginx:1.27.5-alpine
COPY infra/asset-server.conf /etc/nginx/conf.d/default.conf
COPY assets/generated /usr/share/nginx/html/assets
COPY assets/design /usr/share/nginx/html/design
