package com.convention.booking.client;

import com.convention.booking.client.dto.UserDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestHeader;
import java.util.List;

@FeignClient(name = "user-service")
public interface UserServiceClient {

    @GetMapping("/users/{id}")
    UserDto getUserById(@PathVariable("id") Long id);

    @GetMapping("/users/internal/lookup")
    List<UserDto> getUsersByIds(@RequestParam("ids") List<Long> ids,
                                @RequestHeader("X-Internal-Service-Key") String internalKey);
}
