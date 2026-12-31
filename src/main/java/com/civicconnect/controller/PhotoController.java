
package com.civicconnect.controller;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.civicconnect.repository.ComplaintRepository;

@RestController
@RequestMapping("/api/complaints")
public class PhotoController {

    private final ComplaintRepository complaintRepository;

    @Value("${app.upload.dir}")
    private String uploadDirectory;

    public PhotoController(ComplaintRepository complaintRepository) {
        this.complaintRepository = complaintRepository;
    }

    // View the photograph attached to a complaint
    @GetMapping("/{complaintId}/photo")
    public ResponseEntity<?> getComplaintPhoto(
            @PathVariable String complaintId) {

        return complaintRepository.findById(complaintId)
                .map(complaint -> {

                    String photoPath = complaint.getPhotoPath();

                    if (photoPath == null || photoPath.isBlank()) {
                        return ResponseEntity.notFound().build();
                    }

                    try {
                        Path uploadPath = Paths.get(uploadDirectory)
                                .toAbsolutePath()
                                .normalize();

                        // Use only the stored filename, not a supplied path
                        Path fileName = Paths.get(photoPath).getFileName();

                        if (fileName == null) {
                            return ResponseEntity.badRequest().build();
                        }

                        Path imagePath = uploadPath.resolve(fileName)
                                .normalize();

                        if (!imagePath.startsWith(uploadPath)
                                || !Files.isRegularFile(imagePath)) {
                            return ResponseEntity.notFound().build();
                        }

                        String extension = fileName.toString()
                                .toLowerCase();

                        MediaType mediaType;

                        if (extension.endsWith(".jpg")
                                || extension.endsWith(".jpeg")) {
                            mediaType = MediaType.IMAGE_JPEG;
                        } else if (extension.endsWith(".png")) {
                            mediaType = MediaType.IMAGE_PNG;
                        } else if (extension.endsWith(".webp")) {
                            mediaType = MediaType.parseMediaType("image/webp");
                        } else {
                            return ResponseEntity.badRequest().build();
                        }

                        Resource image = new FileSystemResource(imagePath);

                        return ResponseEntity.ok()
                                .contentType(mediaType)
                                .header(
                                        HttpHeaders.CONTENT_DISPOSITION,
                                        "inline; filename=\"" + fileName + "\""
                                )
                                .header("X-Content-Type-Options", "nosniff")
                                .body(image);

                    } catch (RuntimeException exception) {
                        return ResponseEntity.internalServerError().build();
                    }
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
