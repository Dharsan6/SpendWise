package com.spendwise.service;

import com.spendwise.dto.Requests;
import com.spendwise.dto.Responses;
import com.spendwise.entity.Category;
import com.spendwise.entity.User;
import com.spendwise.enums.TransactionType;
import com.spendwise.exception.ApiException;
import com.spendwise.repository.CategoryRepository;
import com.spendwise.repository.UserRepository;
import com.spendwise.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final CategoryRepository categories;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(UserRepository users, CategoryRepository categories, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.categories = categories;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    private Responses.UserView view(User u) {
        return new Responses.UserView(u.getId(), u.getName(), u.getEmail());
    }

    @Transactional
    public Responses.Auth register(Requests.Register r) {
        String normalizedEmail = r.email().trim().toLowerCase();
        if (users.existsByEmail(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        User u = new User();
        u.setName(r.name().trim());
        u.setEmail(normalizedEmail);
        u.setPasswordHash(encoder.encode(r.password()));
        users.save(u);

        String[] income = {"Salary", "Freelance", "Business", "Investment", "Gift", "Other Income"};
        String[] expense = {"Food", "Transportation", "Shopping", "Education", "Entertainment", "Healthcare", "Bills", "Rent", "Groceries", "Other Expenses"};
        for (String n : income) {
            addDefaultCategory(u, n, TransactionType.INCOME, "TrendingUp", "#059669");
        }
        for (String n : expense) {
            addDefaultCategory(u, n, TransactionType.EXPENSE, "Receipt", "#dc2626");
        }
        return new Responses.Auth(jwt.create(u.getEmail()), view(u));
    }

    private void addDefaultCategory(User u, String name, TransactionType type, String icon, String color) {
        Category c = new Category();
        c.setUser(u);
        c.setName(name);
        c.setType(type);
        c.setIcon(icon);
        c.setColor(color);
        categories.save(c);
    }

    public Responses.Auth login(Requests.Login r) {
        User u = users.findByEmail(r.email().trim().toLowerCase())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!encoder.matches(r.password(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        return new Responses.Auth(jwt.create(u.getEmail()), view(u));
    }

    public User current(String email) {
        return users.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Please sign in again"));
    }

    public Responses.UserView profile(User u) {
        return view(u);
    }

    @Transactional
    public Responses.UserView update(User u, Requests.ProfileInput r) {
        u.setName(r.name().trim());
        users.save(u);
        return view(u);
    }

    @Transactional
    public void password(User u, Requests.PasswordInput r) {
        if (!encoder.matches(r.currentPassword(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        u.setPasswordHash(encoder.encode(r.newPassword()));
        users.save(u);
    }
}
