
package com.civicconnect.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.civicconnect.model.Complaint;

public interface ComplaintRepository
        extends JpaRepository<Complaint, String> {

    // Get complaints that are not archived
    List<Complaint> findByArchivedFalse();

    // Get complaints that have been archived
    List<Complaint> findByArchivedTrue();
}
