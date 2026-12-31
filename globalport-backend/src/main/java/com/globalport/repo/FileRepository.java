package com.globalport.repo;

import com.globalport.model.*;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FileRepository extends JpaRepository<StoredFile, Long> {

}
