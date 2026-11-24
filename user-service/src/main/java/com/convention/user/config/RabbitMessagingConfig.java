package com.convention.user.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMessagingConfig {

    @Bean
    public TopicExchange bookingEventsExchange(
            @Value("${app.messaging.booking-created-exchange:booking.events}") String exchangeName) {
        return new TopicExchange(exchangeName, true, false);
    }

    @Bean
    public Queue bookingCreatedQueue(
            @Value("${app.messaging.booking-created-queue:booking.created.queue}") String queueName) {
        return new Queue(queueName, true);
    }

    @Bean
    public Binding bookingCreatedBinding(
            Queue bookingCreatedQueue,
            TopicExchange bookingEventsExchange,
            @Value("${app.messaging.booking-created-routing-key:booking.created}") String routingKey) {
        return BindingBuilder.bind(bookingCreatedQueue).to(bookingEventsExchange).with(routingKey);
    }

    @Bean
    public MessageConverter rabbitMessageConverter(ObjectMapper objectMapper) {
        return new Jackson2JsonMessageConverter(objectMapper);
    }
}
