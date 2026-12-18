# Stage 1: Build React Production Bundle
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Stage 2: PHP 8.2 + Apache serving React SPA + PHP REST API
FROM php:8.2-apache

RUN docker-php-ext-install pdo_mysql \
    && a2enmod rewrite headers

# Set Apache DocumentRoot to /var/www/app/public
ENV APACHE_DOCUMENT_ROOT=/var/www/app/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf \
    && sed -ri -e 's/AllowOverride None/AllowOverride All/g' /etc/apache2/apache2.conf

WORKDIR /var/www/app
COPY src/ ./src/
COPY database/ ./database/
COPY public/api/ ./public/api/
COPY public/.htaccess ./public/.htaccess
COPY --from=frontend-builder /app/frontend/dist/ ./public/
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

RUN chmod +x /usr/local/bin/docker-entrypoint.sh \
    && mkdir -p /var/www/app/public/uploads \
    && chown -R www-data:www-data /var/www/app/public/uploads

EXPOSE 80
ENTRYPOINT ["docker-entrypoint.sh"]
