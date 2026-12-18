package com.convention.booking.client;

import com.convention.booking.client.dto.HallDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestHeader;
import java.util.List;

@FeignClient(name = "hall-service")
public interface HallServiceClient {

    @GetMapping("/halls/{id}")
    HallDto getHallById(@PathVariable("id") Long id);

    @GetMapping("/halls/internal/lookup")
    List<HallDto> getHallsByIds(@RequestParam("ids") List<Long> ids,
                                @RequestHeader("X-Internal-Service-Key") String internalKey);
}
