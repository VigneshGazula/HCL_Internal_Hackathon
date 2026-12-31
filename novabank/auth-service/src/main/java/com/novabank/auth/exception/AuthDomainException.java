package com.novabank.auth.exception;

import com.novabank.shared.error.ErrorCode;
import org.springframework.http.HttpStatus;

public class AuthDomainException extends RuntimeException {

    private final HttpStatus status;
    private final ErrorCode code;

    public AuthDomainException(HttpStatus status, ErrorCode code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() { return status; }
    public ErrorCode getCode() { return code; }
}
