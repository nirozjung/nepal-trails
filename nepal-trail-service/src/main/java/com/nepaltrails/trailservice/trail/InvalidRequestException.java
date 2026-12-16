package com.nepaltrails.trailservice.trail;

/** Client sent something we can't accept. Mapped to HTTP 400 by {@link ApiExceptionHandler}. */
public class InvalidRequestException extends RuntimeException {

    public InvalidRequestException(String message) {
        super(message);
    }
}
