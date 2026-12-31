
package com.civicconnect.controller;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.civicconnect.model.Complaint;
import com.civicconnect.repository.ComplaintRepository;
import com.civicconnect.service.PhotoStorageService;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintRepository complaintRepository;
    private final PhotoStorageService photoStorageService;

    private static final Set<String> ALLOWED_STATUSES =
            Set.of("Pending", "In Progress", "Resolved");

    private static final Set<String> ALLOWED_VERIFICATION_STATUSES =
            Set.of(
                    "Pending Verification",
                    "Verified",
                    "Needs More Information",
                    "Duplicate",
                    "Rejected"
            );

    public ComplaintController(
            ComplaintRepository complaintRepository,
            PhotoStorageService photoStorageService) {

        this.complaintRepository = complaintRepository;
        this.photoStorageService = photoStorageService;
    }

    // Get all complaints that have not been archived
    @GetMapping
    public List<Complaint> getAllComplaints() {
        return complaintRepository.findByArchivedFalse()
                .stream()
                .sorted((a, b) ->
                        b.getCreatedAt().compareTo(a.getCreatedAt()))
                .toList();
        }

    // Get one complaint using its ID
    @GetMapping("/{complaintId}")
    public ResponseEntity<Complaint> getComplaint(
            @PathVariable String complaintId) {

        return complaintRepository.findById(complaintId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Submit a new complaint with an optional photograph
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createComplaint(
            @RequestParam String title,
            @RequestParam String category,
            @RequestParam String description,
            @RequestParam String address,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) MultipartFile photo) {

                if (title.isBlank() || category.isBlank()
                        || description.isBlank() || address.isBlank()) {

                return ResponseEntity.badRequest()
                        .body(Map.of("message",
                                "Please complete all required fields."));
                }

        String photoPath = null;

        try {
            if (photo != null && !photo.isEmpty()) {
                photoPath = photoStorageService.storePhoto(photo);
            }

            Complaint complaint = new Complaint();

            complaint.setComplaintId(
                    "CC-" + UUID.randomUUID()
                            .toString()
                            .substring(0, 8)
                            .toUpperCase()
            );

            complaint.setTitle(title);
            complaint.setCategory(category);
            complaint.setDescription(description);
            complaint.setAddress(address);
            complaint.setLatitude(latitude);
            complaint.setLongitude(longitude);
            complaint.setCreatedAt(LocalDateTime.now());
            complaint.setStatus("Pending");
            complaint.setPhotoPath(photoPath);

            Complaint savedComplaint =
                    complaintRepository.save(complaint);

            return ResponseEntity.ok(savedComplaint);

        } catch (IllegalArgumentException exception) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", exception.getMessage()));

        } catch (IOException exception) {

            return ResponseEntity.internalServerError()
                    .body(Map.of("message",
                            "Unable to save the uploaded photograph."));
        }
    }

    // Update a complaint's progress status
    @PutMapping("/{complaintId}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable String complaintId,
            @RequestBody Map<String, String> request) {

        String newStatus = request.get("status");

        if (newStatus == null ||
                !ALLOWED_STATUSES.contains(newStatus)) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Invalid complaint status."));
        }

        return complaintRepository.findById(complaintId)
                .map(complaint -> {
                    complaint.setStatus(newStatus);

                    Complaint updated =
                            complaintRepository.save(complaint);

                    return ResponseEntity.ok(updated);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // Update a complaint's verification decision
    @PutMapping("/{complaintId}/verification")
    public ResponseEntity<?> updateVerification(
            @PathVariable String complaintId,
            @RequestBody Map<String, String> request) {

        String verificationStatus =
                request.get("verificationStatus");

        String verificationReason =
                request.getOrDefault("verificationReason", "").trim();

        if (verificationStatus == null ||
                !ALLOWED_VERIFICATION_STATUSES.contains(
                        verificationStatus)) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Invalid verification status."));
        }

        if ((verificationStatus.equals("Duplicate")
                || verificationStatus.equals("Rejected"))
                && verificationReason.isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Please provide a reason for this decision."));
        }

        return complaintRepository.findById(complaintId)
                .map(complaint -> {

                    complaint.setVerificationStatus(
                            verificationStatus);

                    complaint.setVerificationReason(
                            verificationReason);

                    Complaint updated =
                            complaintRepository.save(complaint);

                    return ResponseEntity.ok(updated);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // Archive a complaint instead of permanently deleting it
        @DeleteMapping("/{complaintId}")
        public ResponseEntity<?> archiveComplaint(
                @PathVariable String complaintId) {

        return complaintRepository.findById(complaintId)
                .map(complaint -> {

                        complaint.setArchived(true);

                        complaintRepository.save(complaint);

                        return ResponseEntity.ok(
                                Map.of("message",
                                        "Complaint archived successfully.")
                        );
                })
                .orElse(
                        ResponseEntity.notFound().build()
                );
        }

    // Get all archived complaints
    @GetMapping("/archived")
    public List<Complaint> getArchivedComplaints() {

        return complaintRepository.findByArchivedTrue()
                .stream()
                .sorted((a, b) ->
                        b.getCreatedAt().compareTo(a.getCreatedAt()))
                .toList();
    }

    // Restore an archived complaint
    @PutMapping("/{complaintId}/restore")
    public ResponseEntity<?> restoreComplaint(
            @PathVariable String complaintId) {

        return complaintRepository.findById(complaintId)
                .map(complaint -> {

                    if (!complaint.isArchived()) {
                        return ResponseEntity.badRequest()
                                .body(Map.of("message",
                                        "This complaint is not archived."));
                    }

                    complaint.setArchived(false);

                    Complaint restored =
                            complaintRepository.save(complaint);

                    return ResponseEntity.ok(restored);
                })
                .orElse(ResponseEntity.notFound().build());
    }

}
