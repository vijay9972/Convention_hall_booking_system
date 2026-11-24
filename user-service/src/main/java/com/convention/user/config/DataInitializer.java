package com.convention.user.config;

import com.convention.user.entity.Role;
import com.convention.user.entity.User;
import com.convention.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String customerEmail;
    private final String customerPassword;

    public DataInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${demo.admin.email}") String adminEmail,
            @Value("${demo.admin.password:}") String adminPassword,
            @Value("${demo.customer.email}") String customerEmail,
            @Value("${demo.customer.password:}") String customerPassword) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.customerEmail = customerEmail;
        this.customerPassword = customerPassword;
    }

    @Override
    public void run(String... args) {
        if (hasValue(adminPassword) && !userRepository.existsByEmail(adminEmail)) {
            User admin = new User();
            admin.setName("Super Admin");
            admin.setEmail(adminEmail);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setPhone("+1-555-0100");
            admin.setRole(Role.ADMIN);
            userRepository.save(admin);
            log.info("Bootstrap administrator created for {}", adminEmail);
        } else if (!hasValue(adminPassword)) {
            log.info("Bootstrap administrator seed skipped; set DEMO_ADMIN_PASSWORD to enable it.");
        }

        if (hasValue(customerPassword) && !userRepository.existsByEmail(customerEmail)) {
            User customer = new User();
            customer.setName("John Doe");
            customer.setEmail(customerEmail);
            customer.setPassword(passwordEncoder.encode(customerPassword));
            customer.setPhone("+1-555-0199");
            customer.setRole(Role.CUSTOMER);
            userRepository.save(customer);
            log.info("Bootstrap customer created for {}", customerEmail);
        } else if (!hasValue(customerPassword)) {
            log.info("Bootstrap customer seed skipped; set DEMO_CUSTOMER_PASSWORD to enable it.");
        }
    }

    private boolean hasValue(String value) {
        return value != null && !value.isBlank();
    }
}
