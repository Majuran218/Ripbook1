<?php
require_once '../config.php';
require_once '../../includes/Task.php';

// Get user_id from query parameter
$user_id = isset($_GET['user_id']) ? $_GET['user_id'] : null;

if($user_id) {
    $task = new Task();
    $stmt = $task->read($user_id);
    $num = $stmt->rowCount();
    
    if($num > 0) {
        $tasks_arr = array();
        
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $task_item = array(
                "id" => $row['id'],
                "title" => $row['title'],
                "description" => $row['description'],
                "status" => $row['status'],
                "priority" => $row['priority'],
                "due_date" => $row['due_date'],
                "created_at" => $row['created_at']
            );
            array_push($tasks_arr, $task_item);
        }
        
        http_response_code(200);
        echo json_encode($tasks_arr);
    } else {
        http_response_code(404);
        echo json_encode(["message" => "No tasks found."]);
    }
} else {
    http_response_code(400);
    echo json_encode(["message" => "User ID is required."]);
}
?>