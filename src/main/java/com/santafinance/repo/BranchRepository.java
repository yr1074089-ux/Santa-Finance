package com.santafinance.repo;

import com.santafinance.model.Branch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface BranchRepository extends JpaRepository<Branch, Long> {
    @Query("select b from Branch b where lower(b.city) like lower(concat('%', :q, '%')) "
         + "or lower(b.state) like lower(concat('%', :q, '%')) "
         + "or lower(b.name) like lower(concat('%', :q, '%')) "
         + "or b.pincode like concat('%', :q, '%') order by b.city, b.name")
    List<Branch> search(@Param("q") String q);
}
