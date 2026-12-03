FROM postgres:18-alpine

RUN apk add --no-cache curl

COPY reset-demo.sh /usr/local/bin/reset-demo
RUN chmod 755 /usr/local/bin/reset-demo

ENTRYPOINT ["reset-demo"]
