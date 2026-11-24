package com.convention.hall.config;

import com.convention.hall.entity.Hall;
import com.convention.hall.entity.HallStatus;
import com.convention.hall.repository.HallRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final HallRepository hallRepository;

    public DataInitializer(HallRepository hallRepository) {
        this.hallRepository = hallRepository;
    }

    @Override
    public void run(String... args) {
        if (hallRepository.count() == 0) {
            List<Hall> halls = List.of(
                    new Hall(null, "Grand Imperial Ballroom", "Downtown Metro, City Center", 1200,
                            new BigDecimal("350.00"),
                            "A breathtaking ballroom with crystal chandeliers, grand staircases, state-of-the-art acoustics, and customizable ambient LED lighting. Ideal for lavish weddings, galas, and corporate summits.",
                            "Central AC, High-Speed WiFi, Surround Audio System, Projectors, Green Room, Valet Parking, Buffet Dining Area, Bridal Suite",
                            "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80",
                            HallStatus.ACTIVE),

                    new Hall(null, "Emerald Royal Pavilion", "Uptown Lakeside, North Wing", 800,
                            new BigDecimal("260.00"),
                            "Nestled along scenic lake views, this pavilion offers floor-to-ceiling glass panoramic vistas, landscaped outdoor lawns, and contemporary interior aesthetics.",
                            "Lake View Patio, Central AC, Modern AV Equipment, Catering Kitchen, Valet Parking, Cocktail Lounge",
                            "https://images.unsplash.com/photo-1545232979-fbf68fe9ec41?auto=format&fit=crop&w=1200&q=80",
                            HallStatus.ACTIVE),

                    new Hall(null, "Sapphire Business & Expo Auditorium", "Tech Corridor, Innovation Park", 500,
                            new BigDecimal("180.00"),
                            "Built specifically for conferences, product launches, panel discussions, and technical summits. Features tiered acoustic seating and dual 4K LED projection walls.",
                            "4K Dual Projectors, Stage Lighting, Wireless Mic Systems, Simultaneous Translation Booths, Fiber WiFi, Live Streaming Ready",
                            "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80",
                            HallStatus.ACTIVE),

                    new Hall(null, "Crystal Palace Banquet", "Westside Boulevard, Suite 400", 350,
                            new BigDecimal("120.00"),
                            "An intimate and luxurious banquet hall designed for birthday celebrations, anniversaries, engagement ceremonies, and executive dinners.",
                            "AC, Ambient Mood Lighting, Private Bar, DJ Sound Station, Dance Floor, Secure Parking",
                            "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80",
                            HallStatus.ACTIVE),

                    new Hall(null, "Lotus Heritage Convention Center", "Old City Cultural Quarter", 650,
                            new BigDecimal("210.00"),
                            "Combining classical architecture with modern event amenities, featuring sculpted arches, spacious dining corridors, and an expansive stage area.",
                            "Traditional & Modern Decor Options, Large Dining Hall, Dressing Rooms, Generator Backup, Stage Lighting, Dedicated Parking",
                            "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80",
                            HallStatus.ACTIVE),

                    new Hall(null, "Summit Skyline Rooftop Hall", "Financial District Tower, 32nd Fl", 250,
                            new BigDecimal("290.00"),
                            "An ultra-modern high-rise venue offering 360-degree skyline views of the city. Perfect for evening cocktail parties, VIP receptions, and elite networking evenings.",
                            "Panoramic Skyline Terrace, Designer Furniture, Barista Station, Retractable Glass Roof, Sound System, VIP Elevator Access",
                            "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=80",
                            HallStatus.ACTIVE)
            );

            hallRepository.saveAll(halls);
            log.info("Successfully seeded 6 convention halls!");
        }
    }
}
