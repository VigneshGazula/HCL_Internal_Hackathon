package com.novabank.card.provisioning;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
public class PinGenerator {

    private final SecureRandom secureRandom = new SecureRandom();

    public String generateFourDigitPin() {
        return String.format("%04d", secureRandom.nextInt(10_000));
    }
}
