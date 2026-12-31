package com.novabank.card.exception;

import com.novabank.shared.error.ErrorCode;
import org.springframework.http.HttpStatus;

public class CardDomainException extends RuntimeException {

    private final HttpStatus status;
    private final ErrorCode errorCode;

    public CardDomainException(HttpStatus status, ErrorCode errorCode, String message) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}
