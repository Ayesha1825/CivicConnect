
package com.civicconnect.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.civicconnect.model.Feedback;
import com.civicconnect.repository.FeedbackRepository;

@RestController
@RequestMapping("/api/feedback")
public class FeedbackController {

    private final FeedbackRepository feedbackRepository;

    public FeedbackController(
            FeedbackRepository feedbackRepository) {

        this.feedbackRepository = feedbackRepository;
    }

    // Receive and save resident feedback
    @PostMapping
    public ResponseEntity<?> submitFeedback(
            @RequestBody Map<String, String> request) {

        String name = request.getOrDefault("name", "").trim();
        String comments = request.getOrDefault("comments", "").trim();
        String ratingValue = request.get("rating");

        if (ratingValue == null || ratingValue.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Please select a rating."));
        }

        int rating;

        try {
            rating = Integer.parseInt(ratingValue);
        } catch (NumberFormatException exception) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid rating."));
        }

        if (rating < 1 || rating > 5) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Rating must be between 1 and 5."));
        }

        Feedback feedback = new Feedback();

        feedback.setName(name);
        feedback.setRating(rating);
        feedback.setComments(comments);
        feedback.setSubmittedAt(LocalDateTime.now());

        Feedback savedFeedback = feedbackRepository.save(feedback);

        return ResponseEntity.ok(savedFeedback);
    }

    // Retrieve submitted feedback
    @GetMapping
    public List<Feedback> getAllFeedback() {
        return feedbackRepository.findAll();
    }
}
