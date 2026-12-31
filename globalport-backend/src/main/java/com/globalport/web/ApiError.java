package com.globalport.web;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

final class ApiError {
    static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    static ResponseStatusException forbidden(String message) {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, message);
    }

    static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found.");
    }

    private ApiError() {}
}
