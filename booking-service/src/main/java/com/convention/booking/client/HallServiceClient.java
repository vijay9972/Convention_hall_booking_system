package com.convention.booking.client;

import com.convention.booking.client.dto.HallDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "hall-service")
public interface HallServiceClient {

    @GetMapping("/halls/{id}")
    HallDto getHallById(@PathVariable("id") Long id);
}
