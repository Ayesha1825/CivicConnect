
package com.civicconnect.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

@Configuration
public class SecurityConfig {

    // Store the login session in the server
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    // Protect requests against CSRF attacks
    @Bean
    public CsrfTokenRepository csrfTokenRepository() {
        CookieCsrfTokenRepository repository =
                CookieCsrfTokenRepository.withHttpOnlyFalse();

        repository.setHeaderName("X-CSRF-TOKEN");

        return repository;
    }

    // Encrypt the administrator's password
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Create the administrator account using environment variables
    @Bean
    public UserDetailsService userDetailsService(
            PasswordEncoder passwordEncoder,
            @Value("${ADMIN_USERNAME}") String username,
            @Value("${ADMIN_PASSWORD}") String password) {

        UserDetails admin = User.withUsername(username)
                .password(passwordEncoder.encode(password))
                .roles("ADMIN")
                .build();

        return new InMemoryUserDetailsManager(admin);
    }

    // Set the access rules for CivicConnect
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SecurityContextRepository securityContextRepository,
            CsrfTokenRepository csrfTokenRepository) throws Exception {

        http
            .csrf(csrf -> csrf
                    .csrfTokenRepository(csrfTokenRepository)
                    .csrfTokenRequestHandler(
                            new CsrfTokenRequestAttributeHandler()
                    )
            )

            .securityContext(context -> context
                    .securityContextRepository(securityContextRepository)
                    .requireExplicitSave(true)
            )

            .authorizeHttpRequests(auth -> auth

                    // Public pages and login endpoints
                    .requestMatchers(
                            "/",
                            "/index.html",
                            "/style.css",
                            "/script.js",
                            "/admin-login.html",
                            "/admin-login.css",
                            "/admin-login.js",
                            "/api/admin/login",
                            "/api/admin/csrf"
                    ).permitAll()

                    // Administrator-only pages and operations
                    .requestMatchers("/admin.html").authenticated()

                    .requestMatchers(
                            HttpMethod.GET,
                            "/api/complaints/archived",
                            "/api/feedback"
                    ).authenticated()

                    .requestMatchers(
                            HttpMethod.PUT,
                            "/api/complaints/*/status",
                            "/api/complaints/*/verification",
                            "/api/complaints/*/restore"
                    ).authenticated()

                    .requestMatchers(
                            HttpMethod.DELETE,
                            "/api/complaints/*"
                    ).authenticated()

                    // Public resident features
                    .requestMatchers(
                            HttpMethod.GET,
                            "/api/complaints/*/photo",
                            "/api/complaints",
                            "/api/complaints/*"
                    ).permitAll()

                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/complaints",
                            "/api/feedback"
                    ).permitAll()

                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/admin/logout"
                    ).authenticated()

                    .anyRequest().permitAll()
            )

            // Redirect dashboard visitors to the login page
            .exceptionHandling(exceptions -> exceptions
                    .authenticationEntryPoint((request, response, error) -> {
                        if ("/admin.html".equals(request.getRequestURI())) {
                            response.sendRedirect("/admin-login.html");
                        } else {
                            response.sendError(401);
                        }
                    })
            );

        return http.build();
    }
    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration)
            throws Exception {

        return configuration.getAuthenticationManager();
    }
}
