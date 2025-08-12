package student_reg;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintWriter;
import java.sql.Connection;
import java.sql.Date;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.SQLException;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

import org.json.JSONObject;

@WebServlet("/RegisterStudent")
public class RegisterStudent extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        // Allow CORS so your VS Code frontend can talk to Tomcat
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");

        response.setContentType("application/json");
        PrintWriter out = response.getWriter();

        Connection conn = null;
        PreparedStatement stmt = null;

        try {
            // Read JSON from request body
            StringBuilder sb = new StringBuilder();
            BufferedReader reader = request.getReader();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            JSONObject json = new JSONObject(sb.toString());

            String name = json.getString("name");
            String email = json.getString("email");
            String dob = json.getString("dob");
            int age = json.getInt("age");
            String gender = json.getString("gender");
            String phone = json.getString("phone");
            String address = json.getString("address");
            String state = json.getString("state");
            String district = json.getString("district");
            String place = json.getString("place");
            String course = json.getString("course");

            // JDBC Connection
            Class.forName("com.mysql.cj.jdbc.Driver");
            conn = DriverManager.getConnection(
                "jdbc:mysql://localhost:3306/students", "nagaraj", "127522@123Az");

            String sql = "INSERT INTO students "
                       + "(name, email, dob, age, gender, phone, address, state, district, place, course) "
                       + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

            stmt = conn.prepareStatement(sql);
            stmt.setString(1, name);
            stmt.setString(2, email);
            stmt.setDate(3, Date.valueOf(dob)); // yyyy-MM-dd
            stmt.setInt(4, age);
            stmt.setString(5, gender);
            stmt.setString(6, phone);
            stmt.setString(7, address);
            stmt.setString(8, state);
            stmt.setString(9, district);
            stmt.setString(10, place);
            stmt.setString(11, course);

            int rows = stmt.executeUpdate();

            if (rows > 0) {
                response.setStatus(HttpServletResponse.SC_OK);
                out.print("{\"message\":\"Student registered successfully\"}");
            } else {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                out.print("{\"message\":\"Failed to register student\"}");
            }

        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print("{\"error\":\"" + e.getMessage() + "\"}");
            e.printStackTrace();
        } finally {
            try {
                if (stmt != null) stmt.close();
                if (conn != null) conn.close();
            } catch (SQLException e) {
                e.printStackTrace();
            }
        }
    }
}
