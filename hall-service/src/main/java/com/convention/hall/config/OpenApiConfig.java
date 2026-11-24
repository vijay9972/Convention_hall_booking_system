package com.convention.hall.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI hallServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Hall Service API")
                        .description("Convention Hall Booking System - Hall Catalog & Management Service")
                        .version("1.0.0")
                        .contact(new Contact().name("Engineering Team").email("support@conventionhall.com")));
    }
}
