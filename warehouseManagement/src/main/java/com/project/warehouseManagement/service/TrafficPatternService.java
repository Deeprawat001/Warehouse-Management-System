package com.project.warehouseManagement.service;

import org.springframework.stereotype.Service;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.Map;

@Service
public class TrafficPatternService {
    
    private final Map<String, TrafficPattern> zoneTrafficPatterns;
    
    public TrafficPatternService() {
        this.zoneTrafficPatterns = initializeTrafficPatterns();
    }
    
    public int getTrafficDelay(String zone, LocalDateTime dateTime) {
        TrafficPattern pattern = zoneTrafficPatterns.getOrDefault(zone, 
            zoneTrafficPatterns.get("DEFAULT"));
        return pattern.getDelay(dateTime);
    }
    
    private Map<String, TrafficPattern> initializeTrafficPatterns() {
        Map<String, TrafficPattern> patterns = new HashMap<>();
        
        // Clement Town Pattern
        patterns.put("CLEMENT_TOWN", new TrafficPattern()
            .addPeakHour(LocalTime.of(8, 0), LocalTime.of(10, 0), 5)
            .addPeakHour(LocalTime.of(17, 0), LocalTime.of(19, 0), 8)
            .addSchoolTime(LocalTime.of(7, 30), LocalTime.of(8, 30), 3)
            .addSchoolTime(LocalTime.of(14, 0), LocalTime.of(15, 0), 3));
        
        // Rajpur Road Pattern
        patterns.put("RAJPUR_ROAD", new TrafficPattern()
            .addPeakHour(LocalTime.of(8, 0), LocalTime.of(10, 0), 8)
            .addPeakHour(LocalTime.of(17, 0), LocalTime.of(19, 0), 10)
            .addWeekendDelay(5));
        
        // Mussoorie Diversion Pattern
        patterns.put("MUSSOORIE_DIVERSION", new TrafficPattern()
            .addPeakHour(LocalTime.of(8, 0), LocalTime.of(10, 0), 10)
            .addPeakHour(LocalTime.of(17, 0), LocalTime.of(19, 0), 12)
            .addWeekendDelay(15) // Heavy tourist traffic on weekends
            .addHolidayDelay(20));
        
        // Default Pattern
        patterns.put("DEFAULT", new TrafficPattern()
            .addPeakHour(LocalTime.of(8, 0), LocalTime.of(10, 0), 5)
            .addPeakHour(LocalTime.of(17, 0), LocalTime.of(19, 0), 5));
        
        return patterns;
    }
    
    private static class TrafficPattern {
        private final Map<TimeRange, Integer> peakHours = new HashMap<>();
        private int weekendDelay = 0;
        private int holidayDelay = 0;
        
        public TrafficPattern addPeakHour(LocalTime start, LocalTime end, int delay) {
            peakHours.put(new TimeRange(start, end), delay);
            return this;
        }
        
        public TrafficPattern addSchoolTime(LocalTime start, LocalTime end, int delay) {
            peakHours.put(new TimeRange(start, end), delay);
            return this;
        }
        
        public TrafficPattern addWeekendDelay(int delay) {
            this.weekendDelay = delay;
            return this;
        }
        
        public TrafficPattern addHolidayDelay(int delay) {
            this.holidayDelay = delay;
            return this;
        }
        
        public int getDelay(LocalDateTime dateTime) {
            int delay = 0;
            LocalTime time = dateTime.toLocalTime();
            DayOfWeek day = dateTime.getDayOfWeek();
            
            // Check peak hours
            for (Map.Entry<TimeRange, Integer> entry : peakHours.entrySet()) {
                if (entry.getKey().contains(time)) {
                    delay += entry.getValue();
                }
            }
            
            // Add weekend delay
            if (day == DayOfWeek.SATURDAY || day == DayOfWeek.SUNDAY) {
                delay += weekendDelay;
            }
            
            // Add holiday delay (you can implement holiday checking logic here)
            
            return delay;
        }
    }
    
    private static class TimeRange {
        private final LocalTime start;
        private final LocalTime end;
        
        public TimeRange(LocalTime start, LocalTime end) {
            this.start = start;
            this.end = end;
        }
        
        public boolean contains(LocalTime time) {
            return !time.isBefore(start) && !time.isAfter(end);
        }
    }
} 