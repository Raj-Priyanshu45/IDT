package idt.support;

import jakarta.persistence.LockModeType;
import java.util.*;
import org.springframework.data.jpa.repository.*;

interface Conversations extends JpaRepository<Conversation, Long> {
    List<Conversation> findAllByOrderByUpdatedAtDesc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Conversation c where c.id=:id")
    Optional<Conversation> lockById(long id);
}

interface Messages extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByConversationIdOrderByIdAsc(long id);
}

interface Tickets extends JpaRepository<Ticket, String> {
    Optional<Ticket> findByConversationId(long id);
    List<Ticket> findAllByOrderByUpdatedAtDesc();
}

interface Orders extends JpaRepository<ShopOrder, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from ShopOrder o where o.id=:id")
    Optional<ShopOrder> lockById(String id);
}

interface Returns extends JpaRepository<ReturnRequest, String> {
    List<ReturnRequest> findByOrderRefOrderByIdAsc(String order);
    Optional<ReturnRequest> findByOrderRefAndItem(String order, String item);
}
